import assert from 'node:assert/strict'
import {
  DEFAULT_PROGRESSION_SETTINGS,
  PROGRESSION_RULES_VERSION,
  PROGRESSION_SETTINGS_STORAGE_KEY,
  getProgressionRecommendation,
  readProgressionSettings,
  saveProgressionSettings,
  validateProgressionSettings,
} from '../src/utils/progression.js'
import { extractExerciseSessions } from '../src/utils/exercisePerformance.js'
import { getWorkoutVolume, ACTIVE_WORKOUT_STORAGE_KEY, WORKOUT_HISTORY_STORAGE_KEY } from '../src/utils/workouts.js'
import {
  ACTIVE_WORKOUT_TARGETS_KEY,
  clearWorkoutTargets,
  dismissWorkoutRecommendation,
  loadWorkoutTargetState,
  removeWorkoutTarget,
  saveWorkoutTarget,
  validateWorkoutTarget,
} from '../src/utils/workoutTargets.js'

let id = 0
function set(weightKg, reps, { completed = true, setNumber = ++id } = {}) {
  return { id: `set-${++id}`, setNumber, weightKg, reps, completed, completedAt: completed ? '2026-12-01T12:00:00.000Z' : null }
}
function item(exerciseId, weightsAndReps, { plannedSets = weightsAndReps.length, id: itemId = `item-${exerciseId}` } = {}) {
  return { id: itemId, exerciseId, plannedSets, sets: weightsAndReps.map(([weight, reps], index) => set(weight, reps, { setNumber: index + 1 })) }
}
function session(sessionId, finishedAt, exercises) {
  return { version: 1, id: sessionId, routineDayId: null, title: 'Training', status: 'completed', startedAt: new Date(Date.parse(finishedAt) - 3600000).toISOString(), finishedAt, durationSeconds: 3600, exercises }
}
function historySession(id, date, exerciseId, values, plannedSets = values.length) {
  return session(id, date, [item(exerciseId, values, { plannedSets })])
}
function recommendation(sessions, plannedSetCount, exerciseId = 'barbell-bench-press', settings = DEFAULT_PROGRESSION_SETTINGS) {
  return getProgressionRecommendation({ exerciseId, exerciseSessions: extractExerciseSessions(exerciseId, sessions), plannedSetCount, settings })
}

assert.equal(validateProgressionSettings(DEFAULT_PROGRESSION_SETTINGS), true)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, minReps: 0 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, maxReps: 0 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, minReps: 13, maxReps: 8 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, upperBodyIncrementKg: 0 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, lowerBodyIncrementKg: -5 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, lowerBodyIncrementKg: 50.1 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, minimumValidSessions: 4 }), false)
assert.equal(validateProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, recommendationsEnabled: false }), true)

class MemoryStorage {
  constructor(values = new Map(), shouldThrow = false) { this.values = values; this.shouldThrow = shouldThrow }
  getItem(key) { if (this.shouldThrow) throw new Error('blocked'); return this.values.get(key) ?? null }
  setItem(key, value) { if (this.shouldThrow) throw new Error('blocked'); this.values.set(key, value) }
  removeItem(key) { if (this.shouldThrow) throw new Error('blocked'); this.values.delete(key) }
}
const settingsStorage = new MemoryStorage()
assert.equal(readProgressionSettings(settingsStorage).settings.minReps, 8)
assert.equal(saveProgressionSettings({ ...DEFAULT_PROGRESSION_SETTINGS, minReps: 6, maxReps: 10 }, settingsStorage).ok, true)
assert.equal(readProgressionSettings(settingsStorage).settings.maxReps, 10)
settingsStorage.setItem(PROGRESSION_SETTINGS_STORAGE_KEY, '{bad json')
assert.equal(readProgressionSettings(settingsStorage).invalidStoredValue, true)
assert.equal(readProgressionSettings(settingsStorage).settings.minReps, 8)
assert.equal(saveProgressionSettings(DEFAULT_PROGRESSION_SETTINGS, new MemoryStorage(new Map(), true)).error, 'storage-write')

assert.equal(recommendation([], 3).status, 'insufficient_data')
assert.equal(recommendation([historySession('one', '2026-12-01T10:00:00.000Z', 'barbell-bench-press', [[40, 12]])], 3).reasonCode, 'too-few-working-sets')
const upper = recommendation([historySession('upper', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]])], 3)
assert.equal(upper.status, 'increase_load')
assert.equal(upper.suggestedTarget.targetWeightKg, 42.5)
assert.equal(upper.rulesVersion, PROGRESSION_RULES_VERSION)
assert.equal(upper.confidence, 'moderate')
const repeatedEvidence = [
  historySession('upper-old', '2026-12-01T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]]),
  historySession('upper-new', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]]),
]
const highConfidence = recommendation(repeatedEvidence, 3, 'barbell-bench-press', { ...DEFAULT_PROGRESSION_SETTINGS, minimumValidSessions: 2 })
assert.equal(highConfidence.confidence, 'high')
assert.equal(recommendation(repeatedEvidence, 3).confidence, 'high')
const fourSets = recommendation([historySession('four-set', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[30, 4], [35, 5], [40, 12], [40, 12]])], 2)
assert.equal(fourSets.status, 'increase_load')
assert.equal(fourSets.previousPerformance.sets[0].weightKg, 40)
const zeroExternal = recommendation([historySession('zero-external', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[0, 12], [0, 12], [0, 12]])], 3)
assert.equal(zeroExternal.suggestedTarget.targetWeightKg, 2.5)
const lower = recommendation([historySession('lower', '2026-12-02T10:00:00.000Z', 'leg-press', [[100, 12], [100, 12], [100, 12]])], 3, 'leg-press')
assert.equal(lower.suggestedTarget.targetWeightKg, 105)
const repeat = recommendation([historySession('repeat', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 10], [40, 8]])], 3)
assert.equal(repeat.status, 'repeat_load')
assert.equal(repeat.suggestedTarget.targetWeightKg, 40)
const belowMinimum = recommendation([historySession('low', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 7], [40, 10], [40, 10]])], 3)
assert.equal(belowMinimum.status, 'manual_review')
assert.equal(belowMinimum.reasonCode, 'below-minimum-reps')
const mixed = recommendation([historySession('mixed', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[20, 12], [25, 10], [30, 8]])], 3)
assert.equal(mixed.reasonCode, 'mixed-working-weights')
const decimal = recommendation([historySession('decimal', '2026-12-02T10:00:00.000Z', 'dumbbell-bench-press', [[17.5, 12], [17.5, 12], [17.5, 12]])], 3, 'dumbbell-bench-press')
assert.equal(decimal.suggestedTarget.targetWeightKg, 20)

const olderSuccess = historySession('older-success', '2026-12-01T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]])
const newerUnder = historySession('newer-under', '2026-12-03T10:00:00.000Z', 'barbell-bench-press', [[40, 9], [40, 8], [40, 8]])
assert.equal(recommendation([olderSuccess, newerUnder], 3).status, 'repeat_load')
assert.equal(recommendation([olderSuccess, newerUnder], 3).previousPerformance.sessionId, 'newer-under')
const sameDayOlder = historySession('same-day-older', '2026-12-03T09:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]])
const sameDayNewer = historySession('same-day-newer', '2026-12-03T18:00:00.000Z', 'barbell-bench-press', [[40, 8], [40, 8], [40, 8]])
assert.equal(recommendation([sameDayOlder, sameDayNewer], 3).previousPerformance.sessionId, 'same-day-newer')
const invalidCompleted = session('invalid-values', '2026-12-02T10:00:00.000Z', [item('barbell-bench-press', [[-2, 10], [40, 2.5], [null, 10]])])
assert.equal(recommendation([invalidCompleted], 3).status, 'insufficient_data')
const latestIncomplete = session('latest-incomplete', '2026-12-04T10:00:00.000Z', [item('barbell-bench-press', [[null, null], [null, null], [null, null]])])
const noFallback = recommendation([olderSuccess, latestIncomplete], 3)
assert.equal(noFallback.reasonCode, 'latest-session-incomplete')
assert.equal(recommendation([olderSuccess, newerUnder], 3, 'barbell-bench-press', { ...DEFAULT_PROGRESSION_SETTINGS, minimumValidSessions: 3 }).reasonCode, 'history-count')
const changedSetCount = recommendation([historySession('changed-count', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]], 4)], 3)
assert.equal(changedSetCount.status, 'increase_load')
assert.equal(changedSetCount.confidence, 'moderate')
assert.equal(recommendation([olderSuccess], 3, 'barbell-bench-press', { ...DEFAULT_PROGRESSION_SETTINGS, recommendationsEnabled: false }).status, 'disabled')

const bodyweightHistory = [historySession('bodyweight', '2026-12-02T10:00:00.000Z', 'push-up', [[0, 10], [0, 9], [0, 8]])]
const bodyweight = recommendation(bodyweightHistory, 3, 'push-up')
assert.equal(bodyweight.status, 'increase_reps')
assert.equal(bodyweight.suggestedTarget.targetWeightKg, null)
assert.equal(bodyweight.suggestedTarget.targetMaxReps, 12)
assert.equal(recommendation([historySession('bw-max', '2026-12-02T10:00:00.000Z', 'push-up', [[0, 12], [0, 12], [0, 12]])], 3, 'push-up').reasonCode, 'bodyweight-range-reached')
assert.equal(recommendation([historySession('weighted-push', '2026-12-02T10:00:00.000Z', 'push-up', [[10, 10], [0, 9], [0, 8]])], 3, 'push-up').reasonCode, 'ambiguous-bodyweight-load')
assert.equal(recommendation([], 3, 'plank').reasonCode, 'specialized-tracking')
assert.equal(recommendation([], 3, 'treadmill-running').reasonCode, 'specialized-tracking')
assert.equal(getProgressionRecommendation({ exerciseId: 'not-an-exercise', exerciseSessions: [], plannedSetCount: 3 }).status, 'unsupported')

const single = recommendation([historySession('single', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]])], 3)
assert.deepEqual(single, recommendation([historySession('single', '2026-12-02T10:00:00.000Z', 'barbell-bench-press', [[40, 12], [40, 12], [40, 12]])], 3))
assert.equal(single.exerciseId, 'barbell-bench-press')
assert.deepEqual(single.sourceSessionIds, ['single'])

const active = session('active-v1', '2026-12-04T10:00:00.000Z', [item('barbell-bench-press', [[null, null], [null, null], [null, null]])])
active.status = 'active'
delete active.finishedAt
active.exercises[0].sets.forEach((entry) => { entry.completed = false; entry.completedAt = null })
const routineValue = JSON.stringify({ version: 1, days: [] })
const historyValue = JSON.stringify({ version: 1, sessions: [olderSuccess] })
const targetStorage = new MemoryStorage(new Map([
  [ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(active)],
  [WORKOUT_HISTORY_STORAGE_KEY, historyValue],
  ['forge.weeklyRoutine.v1', routineValue],
]))
const target = {
  exerciseId: 'barbell-bench-press', targetWeightKg: 42.5, targetMinReps: 8, targetMaxReps: 12,
  targetSetCount: 3, source: 'suggested', acceptedAt: '2026-12-04T10:00:00.000Z',
  recommendationRulesVersion: 1, sourceSessionIds: ['olderSuccess'],
}
assert.equal(validateWorkoutTarget(target), true)
assert.equal(saveWorkoutTarget('active-v1', 'session-exercise-1', target, targetStorage).ok, true)
assert.equal(loadWorkoutTargetState('active-v1', targetStorage).targets['session-exercise-1'].target.targetWeightKg, 42.5)
assert.equal(loadWorkoutTargetState('other-session', targetStorage).targets['session-exercise-1'], undefined)
assert.equal(JSON.parse(targetStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY)).exercises[0].sets[0].weightKg, null)
assert.equal(JSON.parse(targetStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY)).exercises[0].sets[0].completed, false)
assert.equal(targetStorage.getItem(WORKOUT_HISTORY_STORAGE_KEY), historyValue)
assert.equal(targetStorage.getItem('forge.weeklyRoutine.v1'), routineValue)
assert.equal(saveWorkoutTarget('active-v1', 'session-exercise-1', { ...target, targetWeightKg: -5 }, targetStorage).ok, false)
assert.equal(dismissWorkoutRecommendation('active-v1', 'session-exercise-1', 'barbell-bench-press', targetStorage).ok, true)
assert.equal(loadWorkoutTargetState('active-v1', targetStorage).targets['session-exercise-1'].dismissed, true)
assert.equal(removeWorkoutTarget('active-v1', 'session-exercise-1', targetStorage).ok, true)
assert.equal(loadWorkoutTargetState('active-v1', targetStorage).targets['session-exercise-1'], undefined)
assert.equal(saveWorkoutTarget('active-v1', 'session-exercise-1', { ...target, source: 'manual' }, targetStorage).ok, true)
assert.equal(clearWorkoutTargets('active-v1', targetStorage).ok, true)
assert.deepEqual(loadWorkoutTargetState('active-v1', targetStorage).targets, {})
assert.equal(saveWorkoutTarget('x', 'y', target, new MemoryStorage(new Map(), true)).ok, false)
const malformedTargetStorage = new MemoryStorage(new Map([[ACTIVE_WORKOUT_TARGETS_KEY, '{bad json']]))
assert.equal(loadWorkoutTargetState('active-v1', malformedTargetStorage).error, 'storage-read')
assert.equal(saveWorkoutTarget('active-v1', 'session-exercise-1', target, malformedTargetStorage).ok, false)
assert.equal(getWorkoutVolume(active), 0)

const deletedPerformance = extractExerciseSessions('barbell-bench-press', [newerUnder, olderSuccess])
assert.equal(deletedPerformance.length, 2)
assert.equal(extractExerciseSessions('barbell-bench-press', [olderSuccess]).length, 1)

console.log('Progression validation passed: settings defaults and validation, external-load and bodyweight rules, mixed and incomplete history, latest-session precedence, set-count evidence, unsupported tracking, deterministic derivation, active-target persistence/isolation, storage failures, and actual/history/routine separation.')
