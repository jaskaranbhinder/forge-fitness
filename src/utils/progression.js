import { getExerciseById } from './exercises.js'

export const PROGRESSION_RULES_VERSION = 1
export const PROGRESSION_SETTINGS_STORAGE_KEY = 'forge.progressionSettings.v1'
export const DEFAULT_PROGRESSION_SETTINGS = Object.freeze({
  version: 1,
  minReps: 8,
  maxReps: 12,
  upperBodyIncrementKg: 2.5,
  lowerBodyIncrementKg: 5,
  minimumValidSessions: 1,
  recommendationsEnabled: true,
})

const MAX_REPETITIONS = 100
const MAX_INCREMENT_KG = 50
const EXTERNAL_EQUIPMENT = new Set(['barbell', 'dumbbell', 'cable', 'machine', 'smith_machine'])

export function validateProgressionSettings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1) return false
  return Number.isInteger(value.minReps) && value.minReps >= 1 && value.minReps <= MAX_REPETITIONS
    && Number.isInteger(value.maxReps) && value.maxReps >= 1 && value.maxReps <= MAX_REPETITIONS
    && value.minReps <= value.maxReps
    && Number.isFinite(value.upperBodyIncrementKg) && value.upperBodyIncrementKg > 0 && value.upperBodyIncrementKg <= MAX_INCREMENT_KG
    && Number.isFinite(value.lowerBodyIncrementKg) && value.lowerBodyIncrementKg > 0 && value.lowerBodyIncrementKg <= MAX_INCREMENT_KG
    && Number.isInteger(value.minimumValidSessions) && value.minimumValidSessions >= 1 && value.minimumValidSessions <= 3
    && typeof value.recommendationsEnabled === 'boolean'
}

function getStorage() {
  try { return globalThis.localStorage ?? null } catch { return null }
}

export function readProgressionSettings(storage = getStorage()) {
  if (!storage) return { settings: { ...DEFAULT_PROGRESSION_SETTINGS }, error: 'storage-unavailable', invalidStoredValue: false }
  try {
    const raw = storage.getItem(PROGRESSION_SETTINGS_STORAGE_KEY)
    if (!raw) return { settings: { ...DEFAULT_PROGRESSION_SETTINGS }, error: null, invalidStoredValue: false }
    const value = JSON.parse(raw)
    if (!validateProgressionSettings(value)) {
      return { settings: { ...DEFAULT_PROGRESSION_SETTINGS }, error: 'invalid-settings', invalidStoredValue: true }
    }
    return { settings: value, error: null, invalidStoredValue: false }
  } catch {
    return { settings: { ...DEFAULT_PROGRESSION_SETTINGS }, error: 'storage-read', invalidStoredValue: true }
  }
}

export function saveProgressionSettings(settings, storage = getStorage()) {
  if (!storage) return { ok: false, error: 'storage-unavailable' }
  if (!validateProgressionSettings(settings)) return { ok: false, error: 'invalid-settings' }
  try {
    const serialized = JSON.stringify(settings)
    storage.setItem(PROGRESSION_SETTINGS_STORAGE_KEY, serialized)
    return storage.getItem(PROGRESSION_SETTINGS_STORAGE_KEY) === serialized
      ? { ok: true }
      : { ok: false, error: 'storage-write' }
  } catch {
    return { ok: false, error: 'storage-write' }
  }
}

function recommendation(status, reasonCode, explanation, exerciseId, previousPerformance = null, suggestedTarget = null, confidence = 'insufficient-data', sourceSessionIds = []) {
  return {
    exerciseId,
    status,
    reasonCode,
    explanation,
    previousPerformance,
    suggestedTarget,
    confidence,
    sourceSessionIds,
    rulesVersion: PROGRESSION_RULES_VERSION,
  }
}

function getExerciseClass(exercise, sessions) {
  if (exercise.trackingType === 'reps_only') {
    return exercise.equipment === 'bodyweight' ? 'bodyweight' : 'manual-only'
  }
  if (exercise.trackingType !== 'weight_reps') return 'unsupported'
  if (EXTERNAL_EQUIPMENT.has(exercise.equipment)) return 'external-load'
  if (exercise.equipment !== 'bodyweight') return 'manual-only'

  const loads = sessions.flatMap((session) => Array.isArray(session.completedSets)
    ? session.completedSets.map((set) => set.weightKg)
    : [])
  if (!loads.length || loads.every((weight) => weight === 0)) return 'bodyweight'
  if (loads.every((weight) => weight > 0)) return 'external-load'
  return 'manual-only'
}

function roundKg(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function formatSets(sets) {
  return sets.map(({ weightKg, reps }) => `${weightKg} kg × ${reps}`).join(', ')
}

export function getProgressionRecommendation({ exerciseId, exerciseSessions = [], plannedSetCount, settings = DEFAULT_PROGRESSION_SETTINGS }) {
  const exercise = getExerciseById(exerciseId)
  const safeSettings = validateProgressionSettings(settings) ? settings : DEFAULT_PROGRESSION_SETTINGS
  if (!exercise) return recommendation('unsupported', 'unknown-exercise', 'This exercise ID is not available in the FORGE exercise database.', exerciseId)
  if (!safeSettings.recommendationsEnabled) return recommendation('disabled', 'recommendations-disabled', 'Exercise progression suggestions are turned off in Settings.', exerciseId)

  const exerciseClass = getExerciseClass(exercise, exerciseSessions)
  if (exerciseClass === 'unsupported') {
    return recommendation('unsupported', 'specialized-tracking', `This exercise uses ${exercise.trackingType.replaceAll('_', ' ')} tracking. Weight and repetition progression is not available for that metric.`, exerciseId)
  }
  if (exerciseClass === 'manual-only') {
    return recommendation('manual_review', 'ambiguous-tracking', 'The exercise equipment or tracking method does not provide a clear basis for a load target. Review your logged performance and set a target manually.', exerciseId, null, null, 'manual-review')
  }
  if (!Number.isInteger(plannedSetCount) || plannedSetCount < 1 || plannedSetCount > 20) {
    return recommendation('insufficient_data', 'missing-planned-sets', 'A valid planned set count is needed before a set-by-set target can be prepared.', exerciseId)
  }

  const orderedSessions = exerciseSessions.slice().sort((left, right) => Date.parse(right.finishedAt) - Date.parse(left.finishedAt)
    || String(left.sessionId).localeCompare(String(right.sessionId)))
  const validHistory = orderedSessions.filter((session) => session.completedSets?.length > 0)
  if (validHistory.length < safeSettings.minimumValidSessions) {
    return recommendation('insufficient_data', 'history-count', `There are ${validHistory.length} qualifying completed session${validHistory.length === 1 ? '' : 's'}; ${safeSettings.minimumValidSessions} required by your settings. You can still log this workout manually.`, exerciseId)
  }

  const latest = orderedSessions[0]
  if (!latest) return recommendation('insufficient_data', 'no-history', 'Complete and finish a workout with valid sets for this exercise to establish a baseline.', exerciseId)
  if (!latest.completedSets?.length) {
    return recommendation('insufficient_data', 'latest-session-incomplete', 'The latest completed workout has no valid completed sets for this exercise. Older results are not used to replace this session.', exerciseId, null, null, 'insufficient-data', [latest.sessionId])
  }
  if (latest.completedSets.length < plannedSetCount) {
    return recommendation('insufficient_data', 'too-few-working-sets', `The latest session has ${latest.completedSets.length} valid completed set${latest.completedSets.length === 1 ? '' : 's'}, fewer than the current ${plannedSetCount} planned sets. Enter your target manually.`, exerciseId, { sessionId: latest.sessionId, finishedAt: latest.finishedAt, sets: latest.completedSets }, null, 'insufficient-data', [latest.sessionId])
  }

  const workingSets = latest.completedSets.slice(-plannedSetCount)
  const previousPerformance = {
    sessionId: latest.sessionId,
    finishedAt: latest.finishedAt,
    previousPlannedSetCount: latest.plannedSets,
    sets: workingSets.map(({ setNumber, weightKg, reps }) => ({ setNumber, weightKg, reps })),
  }
  const sourceSessionIds = [latest.sessionId]
  const changedSetCount = latest.plannedSets !== plannedSetCount
  const requiredConsistencyCount = Math.max(2, safeSettings.minimumValidSessions)
  const evidenceSessions = validHistory.slice(0, requiredConsistencyCount)
  const historyConsistent = validHistory.length >= requiredConsistencyCount && evidenceSessions.every((session) => {
    if (session.completedSets.length < plannedSetCount) return false
    const selected = session.completedSets.slice(-plannedSetCount)
    if (exerciseClass === 'bodyweight') return selected.every((set) => set.weightKg === 0)
    return selected.every((set) => Math.abs(set.weightKg - selected[0].weightKg) <= 0.01)
  })
  const confidence = historyConsistent ? 'high' : 'moderate'
  if (workingSets.some(({ reps }) => reps < safeSettings.minReps)) {
    return recommendation('manual_review', 'below-minimum-reps', `At least one of the latest ${plannedSetCount} completed sets was below ${safeSettings.minReps} reps (${formatSets(workingSets)}). Review readiness before choosing a target.`, exerciseId, previousPerformance, null, 'manual-review', sourceSessionIds)
  }

  if (exerciseClass === 'bodyweight') {
    if (workingSets.some(({ weightKg }) => weightKg !== 0)) {
      return recommendation('manual_review', 'ambiguous-bodyweight-load', 'This bodyweight exercise includes nonzero external-load entries. Review those records before choosing a progression target.', exerciseId, previousPerformance, null, 'manual-review', sourceSessionIds)
    }
    if (workingSets.every(({ reps }) => reps >= safeSettings.maxReps)) {
      return recommendation('manual_review', 'bodyweight-range-reached', `All ${plannedSetCount} sets reached ${safeSettings.maxReps} reps. No external load is suggested for this bodyweight exercise; consider your next progression manually.`, exerciseId, previousPerformance, null, 'manual-review', sourceSessionIds)
    }
    return recommendation('increase_reps', 'bodyweight-double-progression', `Your latest completed sets were ${workingSets.map(({ reps }) => `${reps} reps`).join(', ')}. Keep external load at 0 kg and work toward ${safeSettings.maxReps} reps across ${plannedSetCount} sets.`, exerciseId, previousPerformance, {
      targetWeightKg: null,
      targetMinReps: safeSettings.minReps,
      targetMaxReps: safeSettings.maxReps,
      targetSetCount: plannedSetCount,
      source: 'suggested',
    }, confidence, sourceSessionIds)
  }

  const loads = workingSets.map(({ weightKg }) => weightKg)
  const firstLoad = loads[0]
  if (loads.some((load) => Math.abs(load - firstLoad) > 0.01)) {
    return recommendation('manual_review', 'mixed-working-weights', `The latest ${plannedSetCount} completed sets used different weights (${formatSets(workingSets)}). Warm-up and working sets are not distinguished, so no average or load increase is suggested.`, exerciseId, previousPerformance, null, 'manual-review', sourceSessionIds)
  }

  const lowerBody = exercise.primaryMuscle === 'legs'
  const incrementKg = lowerBody ? safeSettings.lowerBodyIncrementKg : safeSettings.upperBodyIncrementKg
  const targetWeightKg = workingSets.every(({ reps }) => reps >= safeSettings.maxReps)
    ? roundKg(firstLoad + incrementKg)
    : firstLoad
  const status = targetWeightKg > firstLoad ? 'increase_load' : 'repeat_load'
  const explanation = status === 'increase_load'
      ? `All ${plannedSetCount} latest working-set approximations reached ${safeSettings.maxReps} reps at ${firstLoad} kg. The configured ${lowerBody ? 'lower-body' : 'upper-body / other'} increment is ${incrementKg} kg; verify the suggested ${targetWeightKg} kg feels appropriate.`
    : `The latest working-set approximations were ${formatSets(workingSets)}. Keep the load at ${firstLoad} kg and work toward ${safeSettings.maxReps} reps before increasing it.`
  const countNote = changedSetCount ? ' The current planned set count differs from the previous routine snapshot; the target uses the last available completed sets.' : ''

  return recommendation(status, status === 'increase_load' ? 'all-sets-at-upper-reps' : 'upper-reps-not-yet-reached', `${explanation}${countNote}`, exerciseId, previousPerformance, {
    targetWeightKg,
    targetMinReps: safeSettings.minReps,
    targetMaxReps: safeSettings.maxReps,
    targetSetCount: plannedSetCount,
    source: 'suggested',
  }, changedSetCount ? 'moderate' : confidence, sourceSessionIds)
}
