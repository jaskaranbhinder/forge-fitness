import { readFile, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { exerciseDatabase } from '../src/data/exercises.js'
import { exerciseImageManifest } from '../src/data/exerciseImageManifest.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDirectory = path.join(root, 'public', 'images', 'exercises')
const outputDirectory = path.join(root, 'dist', 'images', 'exercises')
const errors = []
const byId = new Map(exerciseImageManifest.map((entry) => [entry.exerciseId, entry]))
const outputPaths = new Set()
let restoredCount = 0
let totalBytes = 0

if (byId.size !== exerciseImageManifest.length) errors.push('Duplicate exercise IDs exist in the image manifest.')
for (const entry of exerciseImageManifest) {
  if (outputPaths.has(entry.expectedOutputPath)) errors.push(`Duplicate output mapping: ${entry.expectedOutputPath}`)
  outputPaths.add(entry.expectedOutputPath)
  if (entry.expectedOutputPath !== `/images/exercises/${entry.exerciseId}.webp`) {
    errors.push(`${entry.exerciseId} has a non-canonical output path.`)
  }
}

for (const exercise of exerciseDatabase) {
  const mapping = byId.get(exercise.id)
  if (!mapping) {
    errors.push(`Missing image manifest entry for ${exercise.id}.`)
    continue
  }
  if (exercise.image !== mapping.expectedOutputPath) {
    errors.push(`${exercise.id} database reference does not match the manifest output path.`)
  }
  const expectedPresent = ['processed', 'verified'].includes(mapping.status)
  const fileName = `${exercise.id}.webp`
  for (const directory of [publicDirectory, outputDirectory]) {
    let names
    try { names = await readdir(directory) } catch (error) {
      errors.push(`${directory} is missing: ${error.message}`)
      continue
    }
    const exact = names.includes(fileName)
    const caseVariant = names.find((name) => name.toLowerCase() === fileName.toLowerCase())
    if (expectedPresent && !exact) errors.push(`${fileName} is missing from ${directory}.`)
    if (!expectedPresent && caseVariant) errors.push(`${caseVariant} exists for a missing/rejected mapping in ${directory}.`)
    if (caseVariant && caseVariant !== fileName) errors.push(`Filename casing mismatch: ${caseVariant}.`)
    if (expectedPresent && exact) {
      const fullPath = path.join(directory, fileName)
      const bytes = await readFile(fullPath)
      if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP') {
        errors.push(`${fullPath} does not contain WebP bytes.`)
      }
      if (directory === publicDirectory) totalBytes += (await stat(fullPath)).size
      else restoredCount += 1
    }
  }
}

const publicNames = await readdir(publicDirectory).catch(() => [])
const distNames = await readdir(outputDirectory).catch(() => [])
const publicWebps = publicNames.filter((name) => name.toLowerCase().endsWith('.webp'))
const distWebps = distNames.filter((name) => name.toLowerCase().endsWith('.webp'))
if (publicWebps.length !== exerciseImageManifest.filter((entry) => ['processed', 'verified'].includes(entry.status)).length) {
  errors.push(`Public WebP count ${publicWebps.length} does not match processed manifest count.`)
}
if (distWebps.length !== publicWebps.length) errors.push(`Production WebP count ${distWebps.length} does not match public count ${publicWebps.length}.`)

console.log(`Public processed WebP images: ${publicWebps.length}`)
console.log(`Production WebP images: ${distWebps.length}`)
console.log(`Production images validated: ${restoredCount}`)
console.log(`Public exercise image bytes: ${totalBytes}`)
console.log(`Remaining unavailable exercises: ${exerciseDatabase.length - restoredCount}`)
if (errors.length) {
  errors.forEach((error) => console.error(`ERROR: ${error}`))
  process.exitCode = 1
} else {
  console.log('Exercise image deployment validation passed: exact mappings, casing, WebP signatures, and production inclusion match.')
}
