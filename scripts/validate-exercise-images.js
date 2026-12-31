import { execFileSync } from 'node:child_process'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { exerciseDatabase } from '../src/data/exercises.js'
import { exerciseImageManifest } from '../src/data/exerciseImageManifest.js'
import { muscleCategories } from '../src/data/exerciseCategories.js'
import { validateExerciseDatabase } from '../src/utils/exerciseValidation.js'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outputDirectory = path.join(projectRoot, 'public', 'images', 'exercises')
const sourceRecordsPath = path.join(projectRoot, 'src', 'data', 'exerciseImageSources.json')
const exerciseImageSources = JSON.parse(await readFile(sourceRecordsPath, 'utf8'))
const allowedStatuses = new Set(['missing', 'acquired', 'processed', 'verified', 'rejected'])
const errors = []
const databaseCheck = validateExerciseDatabase()
errors.push(...databaseCheck.errors)

let entries = []
try {
  entries = await readdir(outputDirectory, { withFileTypes: true })
} catch (error) {
  if (error.code !== 'ENOENT') errors.push(`Could not read image output directory: ${error.message}`)
}

const files = entries.filter((entry) => entry.isFile() && entry.name !== '.gitkeep').map((entry) => entry.name)
const manifestById = new Map()
const manifestPaths = new Set()
const exerciseIds = new Set(exerciseDatabase.map(({ id }) => id))
const validOutputNames = new Set(exerciseDatabase.map(({ id }) => `${id}.webp`))
const invalidFilenames = []
const unexpectedAssets = []
const corruptFiles = []

for (const [exerciseId, record] of Object.entries(exerciseImageSources)) {
  if (!exerciseIds.has(exerciseId)) errors.push(`Unknown manifest exercise ID: ${exerciseId}`)
  if (record.status && !allowedStatuses.has(record.status)) {
    errors.push(`${exerciseId} has unknown image status: ${record.status}`)
  }
  if (record.status === 'acquired' || record.status === 'processed' || record.status === 'verified') {
    if (record.sourceType === 'user-provided-local') {
      if (!record.sourceFileName || !record.localSourcePath) {
        errors.push(`${exerciseId} is missing its local source filename or path.`)
      }
      if (record.expectedOutputPath !== `/images/exercises/${exerciseId}.webp`) {
        errors.push(`${exerciseId} has an invalid recorded output path.`)
      }
      if (!record.processingStatus || !record.contentVerificationStatus || !record.licenseVerificationStatus) {
        errors.push(`${exerciseId} is missing independent processing, content, or licensing status.`)
      }
      if (record.licenseVerificationStatus === 'verified' && (!record.creator || !record.license || !record.attribution)) {
        errors.push(`${exerciseId} is marked license-verified without creator, license, and attribution details.`)
      }
    } else {
      if (!record.sourceType || !record.creator || !record.license || !record.attribution) {
        errors.push(`${exerciseId} is missing source, creator, license, or attribution metadata.`)
      }
      if (record.sourceType !== 'generated' && !record.sourceURL) {
        errors.push(`${exerciseId} has no source URL.`)
      }
    }
  }
}

for (const item of exerciseImageManifest) {
  if (manifestById.has(item.exerciseId)) errors.push(`Duplicate manifest mapping: ${item.exerciseId}`)
  manifestById.set(item.exerciseId, item)
  if (manifestPaths.has(item.expectedOutputPath)) errors.push(`Duplicate output path: ${item.expectedOutputPath}`)
  manifestPaths.add(item.expectedOutputPath)

  const expectedPath = `/images/exercises/${item.exerciseId}.webp`
  if (item.expectedOutputPath !== expectedPath) errors.push(`${item.exerciseId} has an invalid expected output path.`)
  if (!allowedStatuses.has(item.status)) errors.push(`${item.exerciseId} has unknown image status: ${item.status}`)
}

for (const exercise of exerciseDatabase) {
  if (!manifestById.has(exercise.id)) errors.push(`Missing manifest row for ${exercise.id}`)
}

for (const fileName of files) {
  if (!validOutputNames.has(fileName)) {
    invalidFilenames.push(fileName)
    unexpectedAssets.push(fileName)
  }
}

const webpFiles = files.filter((fileName) => path.extname(fileName) === '.webp')
if (webpFiles.length > 0) {
  const webpPaths = webpFiles.map((fileName) => path.join(outputDirectory, fileName))
  const python = [
    'from PIL import Image',
    'import json, sys',
    'results = {}',
    'for path in json.load(sys.stdin):',
    '    try:',
    '        with Image.open(path) as image:',
    '            image.verify()',
    '        with Image.open(path) as image:',
    '            image.load()',
    '            results[path] = {"format": image.format, "width": image.width, "height": image.height}',
    '    except Exception as error:',
    '        results[path] = {"error": str(error)}',
    'print(json.dumps(results))',
  ].join('\n')
  let pillowResults = {}
  try {
    pillowResults = JSON.parse(execFileSync('python', ['-c', python], {
      input: JSON.stringify(webpPaths),
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    }))
  } catch (error) {
    for (const fileName of webpFiles) {
      corruptFiles.push(fileName)
      errors.push(`${fileName} could not be checked with Pillow: ${error.message}`)
    }
  }

  for (const fileName of webpFiles) {
    const filePath = path.join(outputDirectory, fileName)
    if (corruptFiles.includes(fileName)) continue
    try {
      const header = await readFile(filePath, { encoding: null, flag: 'r' })
      if (header.toString('ascii', 0, 4) !== 'RIFF' || header.toString('ascii', 8, 12) !== 'WEBP') {
        throw new Error('Invalid WebP signature.')
      }
      const metadata = pillowResults[filePath]
      if (!metadata || metadata.error) throw new Error(metadata?.error ?? 'Pillow returned no result.')
      if (metadata.format !== 'WEBP' || !metadata.width || !metadata.height) {
        throw new Error('Unreadable WebP metadata.')
      }
    } catch (error) {
      corruptFiles.push(fileName)
      errors.push(`${fileName} is corrupt: ${error.message}`)
    }
  }
}

const presentIds = new Set(webpFiles.map((fileName) => path.basename(fileName, '.webp')))
for (const item of exerciseImageManifest) {
  const hasFile = presentIds.has(item.exerciseId)
  if ((item.status === 'processed' || item.status === 'verified') && !hasFile) {
    errors.push(`${item.exerciseId} is marked ${item.status} but its WebP file is missing.`)
  }
  if ((item.status === 'missing' || item.status === 'rejected') && hasFile) {
    errors.push(`${item.exerciseId} has a WebP file but is marked ${item.status}.`)
  }
}

const acquiredCount = exerciseImageManifest.filter(({ status }) => status === 'acquired').length
const processedCount = exerciseImageManifest.filter(({ exerciseId, status }) => (
  (status === 'processed' || status === 'verified') && presentIds.has(exerciseId)
)).length
const verifiedCount = exerciseImageManifest.filter(({ exerciseId, status }) => (
  status === 'verified' && presentIds.has(exerciseId)
)).length
const contentReviewedCount = exerciseImageManifest.filter(({ exerciseId, contentVerificationStatus }) => (
  contentVerificationStatus === 'visually-reviewed' && presentIds.has(exerciseId)
)).length
const licenseVerifiedCount = exerciseImageManifest.filter(({ exerciseId, licenseVerificationStatus }) => (
  licenseVerificationStatus === 'verified' && presentIds.has(exerciseId)
)).length
const missingCount = exerciseDatabase.filter(({ id }) => !presentIds.has(id)).length
const rejectedCount = exerciseImageManifest.reduce((total, item) => (
  total + (item.status === 'rejected' ? 1 : 0) + item.rejectedCandidates.length
), 0)
const duplicateMappings = Math.max(0, exerciseImageManifest.length - manifestById.size)
const unknownManifestIds = Object.keys(exerciseImageSources).filter((id) => !exerciseIds.has(id))

console.log(`Total exercises: ${exerciseDatabase.length}`)
console.log(`Expected image paths: ${exerciseImageManifest.length}`)
console.log(`Acquired source records: ${acquiredCount}`)
console.log(`Processed WebP images: ${processedCount}`)
console.log(`Verified exercise images: ${verifiedCount}`)
console.log(`Visually reviewed exercise images: ${contentReviewedCount}`)
console.log(`License-verified exercise images: ${licenseVerifiedCount}`)
console.log(`Missing image files: ${missingCount}`)
console.log(`Rejected source candidates: ${rejectedCount}`)
console.log(`Corrupted files: ${corruptFiles.length}`)
console.log(`Invalid filenames: ${invalidFilenames.length}`)
console.log(`Duplicate mappings: ${duplicateMappings}`)
console.log(`Unknown manifest IDs: ${unknownManifestIds.length}`)
console.log(`Unexpected assets: ${unexpectedAssets.length}`)
console.log('Coverage by primary muscle category:')

for (const { id } of muscleCategories) {
  const categoryItems = exerciseImageManifest.filter((item) => item.primaryMuscle === id)
  const categoryPresent = categoryItems.filter((item) => presentIds.has(item.exerciseId)).length
  const categoryVerified = categoryItems.filter((item) => (
    item.status === 'verified' && presentIds.has(item.exerciseId)
  )).length
  console.log(`  ${id}: ${categoryPresent}/${categoryItems.length} present, ${categoryVerified} verified`)
}

if (errors.length > 0) {
  errors.forEach((error) => console.error(`ERROR: ${error}`))
  process.exitCode = 1
}
