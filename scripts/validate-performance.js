import assert from 'node:assert/strict'
import {
  extractExerciseSessions,
  getExercisePerformanceStats,
  getExerciseTrend,
  getRecentlyPerformedExercises,
} from '../src/utils/exercisePerformance.js'
import { getExerciseById } from '../src/utils/exercises.js'
import { ACTIVE_WORKOUT_STORAGE_KEY, WORKOUT_HISTORY_STORAGE_KEY, loadWorkoutHistory, validateCompletedWorkout } from '../src/utils/workouts.js'

let setCounter = 0
function set(weightKg, reps, completed = true, setNumber = 1) {
  setCounter += 1
  return { id: `set-${setCounter}`, setNumber, weightKg, reps, completed, completedAt: completed ? '2026-01-01T12:00:00.000Z' : null }
}

function exercise(exerciseId, sets, id = `exercise-${exerciseId}`) {
  return { id, exerciseId, plannedSets: Math.max(1, sets.length), sets }
}

function session(id, finishedAt, exercises) {
  return {
    version: 1,
    id,
    routineDayId: null,
    title: `Workout ${id}`,
    status: 'completed',
    startedAt: new Date(Date.parse(finishedAt) - 3600000).toISOString(),
    finishedAt,
    durationSeconds: 3600,
    exercises,
  }
}

const first = session('workout-1', '2026-06-01T23:30:00.000Z', [
  exercise('barbell-bench-press', [set(40, 10), set(45, 8, true, 2), set(25, 4, false, 3)]),
  exercise('plank', [set(null, null, false)]),
  exercise('treadmill-running', [set(null, null, false)]),
])
const second = session('workout-2', '2026-06-05T16:00:00.000Z', [
  exercise('barbell-bench-press', [set(45, 9), set(12.5, 8, true, 2), set(20, 5, false, 3)]),
  exercise('wide-grip-lat-pulldown', [set(60, 8)]),
])
const third = session('workout-3', '2026-07-10T10:00:00.000Z', [
  exercise('barbell-bench-press', [set(0, 15)]),
])
const sameDay = session('workout-4', '2026-07-10T18:00:00.000Z', [
  exercise('barbell-bench-press', [set(45, 9)]),
])
const old = session('workout-old', '2026-04-01T12:00:00.000Z', [
  exercise('barbell-bench-press', [set(35, 10)]),
])
const history = [second, old, first, sameDay, third]
const historySnapshot = JSON.stringify(history)

assert.deepEqual(extractExerciseSessions('unknown-exercise', history), [])
assert.deepEqual(extractExerciseSessions('plank', history), [])
assert.deepEqual(extractExerciseSessions('dumbbell-bench-press', history), [])
assert.equal(extractExerciseSessions('barbell-bench-press', []).length, 0)
const activeOnly = { ...session('active', '2026-08-03T12:00:00.000Z', [exercise('barbell-bench-press', [set(100, 10)])]), status: 'active' }
assert.equal(extractExerciseSessions('barbell-bench-press', [activeOnly]).length, 0)

const sessions = extractExerciseSessions('barbell-bench-press', history)
assert.equal(sessions.length, 5)
assert.equal(sessions[0].sessionId, 'workout-4')
assert.equal(sessions[1].sessionId, 'workout-3')
assert.equal(sessions[0].exerciseId, 'barbell-bench-press')
assert.equal(sessions.find((item) => item.sessionId === 'workout-1').incompleteSets.length, 1)

const stats = getExercisePerformanceStats(sessions)
assert.equal(stats.timesPerformed, 5)
assert.equal(stats.lastPerformed.sessionId, 'workout-4')
assert.equal(stats.completedSetCount, 7)
assert.equal(stats.averageReps, 9.9)
assert.equal(stats.totalVolumeKg, 2020)
assert.equal(stats.heaviestSet.weightKg, 45)
assert.equal(stats.heaviestSet.reps, 9)
assert.equal(stats.heaviestSet.sessionId, 'workout-4')
assert.equal(stats.highestVolumeSession.sessionId, 'workout-1')
assert.equal(stats.highestVolumeSession.volumeKg, 760)
assert.equal(getExercisePerformanceStats([]).timesPerformed, 0)
assert.equal(getExercisePerformanceStats([]).averageReps, null)

const incompleteOnly = extractExerciseSessions('barbell-bench-press', [
  session('incomplete', '2026-08-01T12:00:00.000Z', [exercise('barbell-bench-press', [set('', '', false)])]),
])
assert.equal(getExercisePerformanceStats(incompleteOnly).timesPerformed, 0)
assert.equal(incompleteOnly[0].incompleteSets.length, 1)

const bodyweight = getExercisePerformanceStats(extractExerciseSessions('push-up', [
  session('bodyweight', '2026-08-02T12:00:00.000Z', [exercise('push-up', [set(0, 15)])]),
]))
assert.equal(bodyweight.timesPerformed, 1)
assert.equal(bodyweight.completedSetCount, 1)
assert.equal(bodyweight.heaviestSet.weightKg, 0)
assert.equal(bodyweight.totalVolumeKg, 0)

const volumeTie = extractExerciseSessions('dumbbell-curl', [
  session('volume-old', '2026-06-01T12:00:00.000Z', [exercise('dumbbell-curl', [set(10, 10)])]),
  session('volume-new', '2026-06-02T12:00:00.000Z', [exercise('dumbbell-curl', [set(20, 5)])]),
])
assert.equal(getExercisePerformanceStats(volumeTie).highestVolumeSession.sessionId, 'volume-new')

const series = getExerciseTrend(sessions, { range: 'all', today: new Date(2026, 6, 10) })
assert.equal(series.length, 5)
assert.equal(series[0].sessionId, 'workout-old')
assert.equal(series.at(-1).sessionId, 'workout-4')
assert.equal(getExerciseTrend(sessions, { range: '30-days', today: new Date(2026, 6, 10) }).length, 2)
assert.equal(getExerciseTrend(sessions, { range: '90-days', today: new Date(2026, 6, 10) }).length, 4)
assert.deepEqual(getExerciseTrend([], { range: 'all' }), [])
assert.equal(getExerciseTrend(extractExerciseSessions('push-up', [
  session('only-zero', '2026-08-02T12:00:00.000Z', [exercise('push-up', [set(0, 15)])]),
]), { range: 'all' })[0].value, 0)

const recent = getRecentlyPerformedExercises(history)
assert.equal(recent[0].exerciseId, 'barbell-bench-press')
assert.equal(new Set(recent.map((item) => item.exerciseId)).size, recent.length)
assert.ok(getExerciseById(recent[0].exerciseId))
assert.equal(JSON.stringify(history), historySnapshot)

const storage = new Map([
  [WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, sessions: history })],
  [ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify({ id: 'active-untouched' })],
  ['forge.routine.v1', JSON.stringify({ version: 1, untouched: true })],
])
const adapter = {
  getItem(key) { return storage.get(key) ?? null },
  setItem(key, value) { storage.set(key, value) },
}
assert.ok(history.every(validateCompletedWorkout), history.map((item) => [item.id, validateCompletedWorkout(item)]).toString())
assert.equal(loadWorkoutHistory(adapter).length, history.length)
storage.set(WORKOUT_HISTORY_STORAGE_KEY, '{invalid json')
assert.deepEqual(loadWorkoutHistory(adapter), [])
assert.equal(storage.get(ACTIVE_WORKOUT_STORAGE_KEY), JSON.stringify({ id: 'active-untouched' }))
assert.equal(storage.get('forge.routine.v1'), JSON.stringify({ version: 1, untouched: true }))

console.log('Performance validation passed: stable ID extraction, incomplete and unsupported exclusion, same-day sessions, statistics, tie-breaking, decimal and zero-weight sets, chronological trends, date ranges, recent exercise deduplication, source immutability, and safe history isolation/corruption recovery.')
