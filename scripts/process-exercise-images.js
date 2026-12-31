import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { exerciseDatabase } from '../src/data/exercises.js'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourceDirectory = path.join(projectRoot, 'assets', 'exercise-image-sources')
const outputDirectory = path.join(projectRoot, 'public', 'images', 'exercises')
const sourceRecordsPath = path.join(projectRoot, 'src', 'data', 'exerciseImageSources.json')
const supportedExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif'])
const reportOnly = process.argv.includes('--report-only')
const allowUnverifiedReplace = process.argv.includes('--replace-unverified')

const aliases = new Map([
  ['farmer-carry', 'farmers-carry'],
  ['kickbacks', 'triceps-kickback'],
  ['reverse-pec-fly', 'reverse-pec-deck'],
  ['rope-push-down', 'rope-pushdown'],
])

const contentReview = new Map([
  ['arnold press.jpg', { status: 'rejected', reason: 'Instructional line illustration, not a real-life exercise photograph.' }],
  ['barbell bent over row.jpg', { status: 'rejected', reason: 'Multi-panel comparison with arrows and text overlays.' }],
  ['barbell squat.jpg', { status: 'rejected', reason: 'The person is setting up a barbell, not performing a squat.' }],
  ['behind back wrist curl.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['chest-dips.jpg', { status: 'rejected', reason: 'Composite with prominent angle and promotional text overlays.' }],
  ['close-grip-latpulldown.jpg', { status: 'rejected', reason: 'Instructional illustration, not a real-life photo.' }],
  ['dumbell-bench-press.jpg', { status: 'rejected', reason: 'Photorealistic appearance includes visibly incoherent equipment lettering; real-photo provenance cannot be established.' }],
  ['dumbell-pullover.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['face pulls.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['farmer carry.jpg', { status: 'rejected', reason: 'Photorealistic appearance includes incoherent equipment lettering; real-photo provenance cannot be established.' }],
  ['front raises.jpg', { status: 'rejected', reason: 'Branded instructional illustration.' }],
  ['kickbacks.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['machine crunch.jpg', { status: 'rejected', reason: 'Product composite with equipment detail callouts.' }],
  ['machine row.jpg', { status: 'rejected', reason: 'Instructional illustration.' }],
  ['machine shoulder press.jpg', { status: 'rejected', reason: 'Promotional title and graphic overlays are embedded in the image.' }],
  ['overhead db extension.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['reverse pec fly.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['reverse wrist curl.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['rope push down.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['seated leg curl.jpg', { status: 'rejected', reason: 'Promotional text and green check graphic are embedded in the image.' }],
  ['seated-cable-rows.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['single arm dumbbell row.jpg', { status: 'rejected', reason: 'Instructional line illustration; duplicate candidate is less suitable than the reviewed photo.' }],
  ['skull crushers.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['upright row.jpg', { status: 'rejected', reason: 'Instructional line illustration.' }],
  ['wrist curl.jpg', { status: 'rejected', reason: 'The photograph shows a wrist-curl machine; the database entry uses dumbbells.' }],
])

const contentExerciseOverrides = new Map([
  ['chest supported db row.jpg', 'single-arm-dumbbell-row'],
])

function normalize(value) {
  return value
    .toLowerCase()
    .replace(/dumbell/g, 'dumbbell')
    .replace(/\bdb\b/g, 'dumbbell')
    .replace(/lat[\s_-]*pulldown/g, 'lat-pulldown')
    .replace(/push[\s_-]*down/g, 'pushdown')
    .replace(/\bbehind[\s_-]+back\b/g, 'behind-the-back')
    .replace(/raises\b/g, 'raise')
    .replace(/pulls\b/g, 'pull')
    .replace(/dips\b/g, 'dip')
    .replace(/ups\b/g, 'up')
    .replace(/crushers\b/g, 'crusher')
    .replace(/rows\b/g, 'row')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .replace(/-+/g, '-')
}

const exercisesByNormalizedName = new Map()
const exercisesById = new Map(exerciseDatabase.map((exercise) => [exercise.id, exercise]))
for (const exercise of exerciseDatabase) {
  exercisesByNormalizedName.set(normalize(exercise.id), exercise)
  exercisesByNormalizedName.set(normalize(exercise.name), exercise)
}

function inspectImages(imagePaths) {
  const python = [
    'from PIL import Image, ImageOps',
    'import json, sys',
    'paths = json.load(sys.stdin)',
    'result = {}',
    'for path in paths:',
    '    try:',
    '        with Image.open(path) as source:',
    '            source.verify()',
    '        with Image.open(path) as source:',
    '            image = ImageOps.exif_transpose(source)',
    '            image.load()',
    '            result[path] = {"format": source.format, "width": image.width, "height": image.height}',
    '    except Exception as error:',
    '        result[path] = {"error": str(error)}',
    'print(json.dumps(result))',
  ].join('\n')
  return JSON.parse(execFileSync('python', ['-c', python], { input: JSON.stringify(imagePaths), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }))
}

function processImages(images) {
  const python = [
    'from PIL import Image, ImageOps',
    'import json, sys',
    'items = json.load(sys.stdin)',
    'results = {}',
    'for item in items:',
    '    source_path, output_path = item["sourcePath"], item["outputPath"]',
    '    try:',
    '        with Image.open(source_path) as source:',
    '            image = ImageOps.exif_transpose(source)',
    '            image.load()',
    '            image.thumbnail((768, 768), Image.Resampling.LANCZOS)',
    '            if image.mode not in ("RGB", "RGBA"):',
    '                image = image.convert("RGB")',
    '            image.save(output_path, format="WEBP", quality=85, method=6)',
    '        with Image.open(output_path) as result:',
    '            result.verify()',
    '        with Image.open(output_path) as result:',
    '            result.load()',
    '            results[source_path] = {"format": result.format, "width": result.width, "height": result.height}',
    '    except Exception as error:',
    '        results[source_path] = {"error": str(error)}',
    'print(json.dumps(results))',
  ].join('\n')
  return JSON.parse(execFileSync('python', ['-c', python], { input: JSON.stringify(images), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }))
}

const entries = (await readdir(sourceDirectory, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name !== '.gitkeep')
const unsupportedFiles = entries.filter((entry) => !supportedExtensions.has(path.extname(entry.name).toLowerCase()))
const imageEntries = entries.filter((entry) => supportedExtensions.has(path.extname(entry.name).toLowerCase()))
const rows = []
const sourcePaths = imageEntries.map((entry) => path.join(sourceDirectory, entry.name))
const inspectedImages = inspectImages(sourcePaths)

for (const entry of imageEntries) {
  const sourceFileName = entry.name
  const sourcePath = path.join(sourceDirectory, sourceFileName)
  const stem = path.basename(sourceFileName, path.extname(sourceFileName))
  const normalizedName = normalize(stem)
  const aliasId = aliases.get(normalizedName)
  const matchedExercise = aliasId
    ? exercisesById.get(aliasId)
    : exercisesByNormalizedName.get(normalizedName)
  const reviewedExercise = contentExerciseOverrides.get(sourceFileName)
  const exercise = reviewedExercise ? exercisesById.get(reviewedExercise) : matchedExercise
  const inspection = inspectedImages[sourcePath]
  const sourceMetadata = inspection && !inspection.error ? inspection : null
  const invalidReason = inspection?.error ?? (!inspection ? 'Pillow returned no integrity result.' : null)

  const review = contentReview.get(sourceFileName) ?? {
    status: 'visually-reviewed',
    reason: 'Real person, exercise position, and relevant equipment were visually reviewed.',
  }

  rows.push({ entry, sourceFileName, sourcePath, matchedExercise, exercise, review, sourceMetadata, invalidReason })
}

const matchedIds = new Set(rows.filter((row) => row.exercise).map((row) => row.exercise.id))
const matchesByExercise = new Map()
for (const row of rows) {
  if (!row.exercise) continue
  const matches = matchesByExercise.get(row.exercise.id) ?? []
  matches.push(row)
  matchesByExercise.set(row.exercise.id, matches)
}
const duplicates = [...matchesByExercise.entries()].filter(([, matches]) => matches.length > 1)
const unmatchedRows = rows.filter((row) => !row.exercise)
const invalidRows = rows.filter((row) => row.invalidReason)
const missingBeforeReview = exerciseDatabase.filter((exercise) => !matchedIds.has(exercise.id))

console.log('Exercise image matching report')
console.log(`Downloaded image files discovered: ${imageEntries.length}`)
console.log(`Exercise records: ${exerciseDatabase.length}`)
console.log(`Filename/content matched exercises: ${matchedIds.size}`)
console.log(`Unmatched filenames: ${unmatchedRows.length}`)
console.log(`Duplicate exercise matches: ${duplicates.length}`)
console.log(`Exercises without a matched source: ${missingBeforeReview.length}`)
console.log(`Invalid image files: ${invalidRows.length}`)
console.log(`Unsupported files: ${unsupportedFiles.length}`)
for (const row of rows) {
  console.log(`  ${row.exercise?.id ?? 'UNMATCHED'} <- ${row.sourceFileName}${row.invalidReason ? ` [INVALID: ${row.invalidReason}]` : ''}${row.review.status === 'rejected' ? ` [REJECTED: ${row.review.reason}]` : ''}`)
}
for (const entry of unsupportedFiles) console.log(`  UNSUPPORTED <- ${entry.name}`)
for (const [exerciseId, matches] of duplicates) {
  console.log(`  DUPLICATE ${exerciseId}: ${matches.map(({ sourceFileName }) => sourceFileName).join(', ')}`)
}

if (unmatchedRows.length || unsupportedFiles.length) process.exitCode = 1
if (!reportOnly) {
const records = JSON.parse(await readFile(sourceRecordsPath, 'utf8'))
const processableRows = rows.filter((row) => (
  row.exercise && row.sourceMetadata && !row.invalidReason && row.review.status === 'visually-reviewed'
))
const rejectedRows = rows.filter((row) => row.exercise && row.sourceMetadata && row.review.status === 'rejected')
const errors = []
let processedCount = 0

await mkdir(outputDirectory, { recursive: true })

const convertibleRows = processableRows.filter((row) => {
  const outputPath = path.join(outputDirectory, `${row.exercise.id}.webp`)
  return !existsSync(outputPath) || allowUnverifiedReplace
})
const convertedImages = processImages(convertibleRows.map((row) => ({
  sourcePath: row.sourcePath,
  outputPath: path.join(outputDirectory, `${row.exercise.id}.processing-${process.pid}.webp`),
})))

for (const row of [...processableRows, ...rejectedRows]) {
  const { exercise, sourceFileName, sourcePath, sourceMetadata, review } = row
  const outputPath = path.join(outputDirectory, `${exercise.id}.webp`)
  const temporaryPath = path.join(outputDirectory, `${exercise.id}.processing-${process.pid}.webp`)
  const existingRecord = records[exercise.id]
  let outputExists = false
  try {
    await stat(outputPath)
    outputExists = true
  } catch {
    outputExists = false
  }

  if (review.status === 'rejected') {
    if (outputExists && existingRecord?.contentVerificationStatus === 'visually-reviewed') {
      const rejectedCandidates = existingRecord.rejectedCandidates ?? []
      if (!rejectedCandidates.some((candidate) => candidate.sourceFileName === sourceFileName)) {
        records[exercise.id] = {
          ...existingRecord,
          rejectedCandidates: [...rejectedCandidates, {
            sourceFileName,
            localSourcePath: path.relative(projectRoot, sourcePath).replaceAll(path.sep, '/'),
            status: 'rejected',
            reason: review.reason,
          }],
        }
      }
      console.log(`Rejected duplicate ${sourceFileName}; keeping the reviewed ${exercise.id} photo.`)
      continue
    }
    records[exercise.id] = {
      sourceType: 'user-provided-local',
      sourceURL: null,
      creator: null,
      license: null,
      attribution: null,
      sourceFileName,
      localSourcePath: path.relative(projectRoot, sourcePath).replaceAll(path.sep, '/'),
      expectedOutputPath: exercise.image,
      outputPath: exercise.image,
      sourceDimensions: { width: sourceMetadata.width, height: sourceMetadata.height },
      sourceFileSizeBytes: (await stat(sourcePath)).size,
      status: outputExists ? 'processed' : 'rejected',
      processingStatus: outputExists ? (existingRecord?.processingStatus ?? 'not-replaced') : 'rejected',
      filenameMatchStatus: row.matchedExercise?.id === exercise.id ? 'matched' : 'content-reassigned',
      contentVerificationStatus: 'rejected',
      licenseVerificationStatus: 'unverified',
      verificationNotes: review.reason,
    }
    console.log(`Rejected ${sourceFileName}: ${review.reason}`)
    continue
  }

  if (outputExists && existingRecord?.status === 'processed' && existingRecord?.sourceFileName === sourceFileName && !allowUnverifiedReplace) {
    console.log(`Already processed ${exercise.id}.webp; leaving the existing asset unchanged.`)
    continue
  }
  if (outputExists && existingRecord?.status === 'verified') {
    errors.push(`${exercise.id}.webp is already verified; refusing to overwrite.`)
    continue
  }
  if (outputExists && !allowUnverifiedReplace) {
    errors.push(`${exercise.id}.webp already exists; use --replace-unverified only after reviewing it.`)
    continue
  }

  try {
    const processedMetadata = convertedImages[sourcePath]
    if (!processedMetadata || processedMetadata.error) {
      throw new Error(processedMetadata?.error ?? 'Pillow returned no processing result.')
    }
    if (processedMetadata.format !== 'WEBP') throw new Error('Pillow did not produce WebP output.')
    if (outputExists) await unlink(outputPath)
    await rename(temporaryPath, outputPath)
    const [sourceStats, outputStats] = await Promise.all([stat(sourcePath), stat(outputPath)])
    records[exercise.id] = {
      sourceType: 'user-provided-local',
      sourceURL: null,
      creator: null,
      license: null,
      attribution: null,
      sourceFileName,
      localSourcePath: path.relative(projectRoot, sourcePath).replaceAll(path.sep, '/'),
      expectedOutputPath: exercise.image,
      outputPath: exercise.image,
      sourceFormat: sourceMetadata.format,
      sourceDimensions: { width: sourceMetadata.width, height: sourceMetadata.height },
      dimensions: { width: processedMetadata.width, height: processedMetadata.height },
      sourceFileSizeBytes: sourceStats.size,
      fileSizeBytes: outputStats.size,
      status: 'processed',
      processingStatus: 'processed',
      filenameMatchStatus: row.matchedExercise?.id === exercise.id ? 'matched' : 'content-reassigned',
      contentVerificationStatus: 'visually-reviewed',
      licenseVerificationStatus: 'unverified',
      verificationNotes: `${review.reason} Processed to WebP with Pillow; original source, photographer, and redistribution license were not supplied and remain unverified.`,
    }
    processedCount += 1
    console.log(`Processed ${sourceFileName} -> ${exercise.id}.webp (${processedMetadata.width}x${processedMetadata.height}, ${outputStats.size} bytes)`)
  } catch (error) {
    try { await unlink(temporaryPath) } catch { /* The temporary output may not exist. */ }
    errors.push(`${sourceFileName}: ${error.message}`)
  }
}

if (processedCount || rejectedRows.length) {
  await writeFile(sourceRecordsPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8')
}
console.log(`Processed WebP images: ${processedCount}`)
console.log(`Content-rejected candidates: ${rejectedRows.length}`)
console.log(`Filename match duplicates requiring review: ${duplicates.length}`)

if (errors.length) {
  errors.forEach((error) => console.error(`ERROR: ${error}`))
  process.exitCode = 1
}
}
