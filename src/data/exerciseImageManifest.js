import { exerciseDatabase } from './exercises.js'
import exerciseImageSources from './exerciseImageSources.json' with { type: 'json' }

export const exerciseImageManifest = exerciseDatabase.map((exercise) => {
  const source = exerciseImageSources[exercise.id] ?? {}

  return {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    primaryMuscle: exercise.primaryMuscle,
    equipment: exercise.equipment,
    expectedOutputPath: exercise.image,
    sourceType: source.sourceType ?? null,
    sourceURL: source.sourceURL ?? null,
    creator: source.creator ?? null,
    license: source.license ?? null,
    attribution: source.attribution ?? null,
    sourceFileName: source.sourceFileName ?? null,
    localSourcePath: source.localSourcePath ?? null,
    outputPath: source.outputPath ?? exercise.image,
    dimensions: source.dimensions ?? null,
    fileSizeBytes: source.fileSizeBytes ?? null,
    filenameMatchStatus: source.filenameMatchStatus ?? null,
    processingStatus: source.processingStatus ?? null,
    contentVerificationStatus: source.contentVerificationStatus ?? 'not-reviewed',
    licenseVerificationStatus: source.licenseVerificationStatus ?? 'unverified',
    rejectedCandidates: source.rejectedCandidates ?? [],
    status: source.status ?? 'missing',
    verificationNotes: source.verificationNotes ?? 'No exercise image has been acquired.',
  }
})
