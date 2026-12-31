import assert from 'node:assert/strict'
import { createEmptyWeeklyRoutine, getRoutineDayForDate, loadWeeklyRoutine, saveWeeklyRoutine } from '../src/utils/routine.js'
import {
  ACTIVE_WORKOUT_STORAGE_KEY,
  WORKOUT_HISTORY_STORAGE_KEY,
  addWorkoutSet,
  canCompleteSet,
  createWorkoutSession,
  finishWorkout,
  getWorkoutProgress,
  getWorkoutVolume,
  isSupportedWorkoutExercise,
  isValidReps,
  isValidWeight,
  loadActiveWorkout,
  loadWorkoutHistory,
  saveActiveWorkout,
  startWorkoutSession,
  updateWorkoutSet,
  validateActiveWorkout,
} from '../src/utils/workouts.js'

class MemoryStorage {
  values = new Map()

  getItem(key) { return this.values.get(key) ?? null }
  setItem(key, value) { this.values.set(key, String(value)) }
  removeItem(key) { this.values.delete(key) }
}

const emptyStorage = new MemoryStorage()
assert.equal(loadActiveWorkout(emptyStorage), null)
assert.deepEqual(loadWorkoutHistory(emptyStorage), [])

const monday = {
  dayId: 'monday',
  title: 'Push day',
  isRestDay: false,
  exercises: [
    { exerciseId: 'barbell-bench-press', plannedSets: 3 },
    { exerciseId: 'push-up', plannedSets: 2 },
    { exerciseId: 'plank', plannedSets: 1 },
  ],
}
const startedAt = new Date('2026-12-28T08:00:00.000Z')
const firstSession = createWorkoutSession(monday, startedAt)
const secondSession = createWorkoutSession(monday, startedAt)
assert.ok(firstSession && secondSession)
assert.notEqual(firstSession.id, secondSession.id)
assert.equal(validateActiveWorkout(firstSession), true)
assert.deepEqual(firstSession.exercises.map(({ exerciseId }) => exerciseId), monday.exercises.map(({ exerciseId }) => exerciseId))
assert.deepEqual(firstSession.exercises.map(({ sets }) => sets.length), [3, 2, 1])
assert.ok(firstSession.exercises.flatMap(({ sets }) => sets).every((set) => set.weightKg === null && set.reps === null && !set.completed))
assert.equal(isSupportedWorkoutExercise('plank'), false)
assert.equal(isSupportedWorkoutExercise('barbell-bench-press'), true)
const sessionStorage = new MemoryStorage()
const startedOnce = startWorkoutSession(monday, startedAt, sessionStorage)
const repeatedStart = startWorkoutSession({ ...monday, title: 'Changed routine title' }, startedAt, sessionStorage)
assert.equal(startedOnce.created, true)
assert.equal(repeatedStart.created, false)
assert.equal(repeatedStart.session.id, startedOnce.session.id)
assert.equal(repeatedStart.session.title, 'Push day')

const invalidRoutine = createWorkoutSession({ ...monday, exercises: [{ exerciseId: 'not-a-real-exercise', plannedSets: 3 }] }, startedAt)
assert.equal(invalidRoutine, null)
assert.equal(createWorkoutSession({ ...monday, isRestDay: true }, startedAt), null)

assert.equal(isValidWeight(2.5), true)
assert.equal(isValidWeight(0), true)
assert.equal(isValidWeight(-1), false)
assert.equal(isValidWeight(''), false)
assert.equal(isValidReps(10), true)
assert.equal(isValidReps(10.5), false)
assert.equal(isValidReps(-1), false)
assert.equal(isValidReps(''), false)
assert.equal(canCompleteSet({ weightKg: null, reps: 8 }), false)
assert.equal(canCompleteSet({ weightKg: 40, reps: 8 }), true)

const bench = firstSession.exercises[0]
const benchSet = bench.sets[0]
let edited = updateWorkoutSet(firstSession, bench.id, benchSet.id, { weightKg: 40, reps: 10 })
assert.equal(canCompleteSet(edited.exercises[0].sets[0]), true)
edited = updateWorkoutSet(edited, bench.id, benchSet.id, { completed: true, completedAt: startedAt.toISOString() })
edited = updateWorkoutSet(edited, bench.id, benchSet.id, { completed: false, completedAt: null })
assert.equal(edited.exercises[0].sets[0].weightKg, 40)
edited = updateWorkoutSet(edited, bench.id, benchSet.id, { completed: true, completedAt: startedAt.toISOString() })
edited = addWorkoutSet(edited, bench.id)
assert.equal(edited.exercises[0].sets.length, 4)
assert.equal(edited.exercises[0].sets[3].setNumber, 4)
assert.equal(edited.exercises[0].sets[3].weightKg, null)
assert.equal(monday.exercises[0].plannedSets, 3)
const changedRoutine = { ...monday, exercises: monday.exercises.map((item) => ({ ...item, plannedSets: 8 })) }
assert.equal(changedRoutine.exercises[0].plannedSets, 8)
assert.equal(firstSession.exercises[0].plannedSets, 3)
assert.equal(canCompleteSet({ weightKg: 0, reps: 12 }), true)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: [{ ...firstSession.exercises[0], sets: 'malformed' }] }), false)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: [{ ...firstSession.exercises[0], exerciseId: 'unknown-exercise' }] }), false)
assert.equal(validateActiveWorkout({ ...firstSession, startedAt: 'not-a-date' }), false)
assert.equal(validateActiveWorkout({ ...firstSession, status: 'paused' }), false)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: [{ ...firstSession.exercises[0], sets: [] }] }), false)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: [{ ...firstSession.exercises[0], sets: [{ ...firstSession.exercises[0].sets[0], weightKg: -2 }] }] }), false)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: [{ ...firstSession.exercises[0], sets: [{ ...firstSession.exercises[0].sets[0], reps: 3.5 }] }] }), false)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: [{ ...firstSession.exercises[0], sets: [{ ...firstSession.exercises[0].sets[0], completed: 'yes' }] }] }), false)
assert.equal(validateActiveWorkout({ ...firstSession, exercises: firstSession.exercises.map((item, index) => index ? item : { ...item, sets: item.sets.map((set) => ({ ...set, id: 'duplicate-set-id' })) }) }), false)
const unsupportedWithValues = {
  ...firstSession,
  exercises: firstSession.exercises.map((item) => item.exerciseId === 'plank'
    ? { ...item, sets: item.sets.map((set) => ({ ...set, weightKg: 0, reps: 10 })) }
    : item),
}
assert.equal(validateActiveWorkout(unsupportedWithValues), false)

const isolationStorage = new MemoryStorage()
const weeklyRoutine = createEmptyWeeklyRoutine()
weeklyRoutine.days[0] = { dayId: 'monday', title: 'Push day', isRestDay: false, exercises: [{ exerciseId: 'barbell-bench-press', plannedSets: 3 }] }
assert.equal(saveWeeklyRoutine(weeklyRoutine, isolationStorage), true)
const isolatedStart = startWorkoutSession(weeklyRoutine.days[0], startedAt, isolationStorage)
assert.equal(isolatedStart.created, true)
const isolatedBench = isolatedStart.session.exercises[0]
let isolatedSession = updateWorkoutSet(isolatedStart.session, isolatedBench.id, isolatedBench.sets[0].id, { weightKg: 40, reps: 10 })
assert.equal(saveActiveWorkout(isolatedSession, isolationStorage), true)
isolatedSession = addWorkoutSet(isolatedSession, isolatedBench.id)
assert.equal(saveActiveWorkout(isolatedSession, isolationStorage), true)
assert.equal(loadWeeklyRoutine(isolationStorage).days[0].exercises[0].plannedSets, 3)
const editedWeeklyRoutine = loadWeeklyRoutine(isolationStorage)
editedWeeklyRoutine.days[0].title = 'Routine edited later'
editedWeeklyRoutine.days[0].exercises[0].plannedSets = 5
assert.equal(saveWeeklyRoutine(editedWeeklyRoutine, isolationStorage), true)
assert.equal(loadActiveWorkout(isolationStorage).title, 'Push day')
assert.equal(loadActiveWorkout(isolationStorage).exercises[0].plannedSets, 3)

const progressAtZero = getWorkoutProgress(createWorkoutSession({ dayId: 'tuesday', title: '', isRestDay: false, exercises: [{ exerciseId: 'plank', plannedSets: 1 }] }, startedAt))
assert.equal(progressAtZero.totalSets, 0)
assert.equal(progressAtZero.percent, 0)

const memory = new MemoryStorage()
assert.equal(saveActiveWorkout(edited, memory, { allowCreate: true }), true)
assert.equal(loadActiveWorkout(memory).id, edited.id)
const progress = getWorkoutProgress(edited)
assert.equal(progress.completedSets, 1)
assert.equal(progress.totalSets, 6)
assert.equal(progress.totalExercises, 2)
assert.equal(getWorkoutVolume(edited), 400)

function makeVolumeSession(weightsAndReps) {
  const session = createWorkoutSession({ dayId: 'monday', title: 'Volume check', isRestDay: false, exercises: [{ exerciseId: 'barbell-bench-press', plannedSets: weightsAndReps.length }] }, startedAt)
  const exercise = session.exercises[0]
  return weightsAndReps.reduce((current, [weightKg, reps, completed = true], index) => {
    let next = updateWorkoutSet(current, exercise.id, exercise.sets[index].id, { weightKg, reps })
    if (completed) next = updateWorkoutSet(next, exercise.id, exercise.sets[index].id, { completed: true, completedAt: startedAt.toISOString() })
    return next
  }, session)
}
assert.equal(getWorkoutVolume(makeVolumeSession([[40, 10], [45, 8], [45, 7]])), 1075)
assert.equal(getWorkoutVolume(makeVolumeSession([[12.5, 8], [7.5, 12], [0, 15]])), 190)
assert.equal(getWorkoutVolume(makeVolumeSession([[20, 10], [25, 8, false]])), 200)
assert.equal(getWorkoutVolume(makeVolumeSession([[0.1, 3], [0.2, 3]])), 0.9)

const finished = finishWorkout(edited, new Date('2026-12-28T08:45:00.000Z'), memory)
assert.equal(finished.ok, true)
assert.equal(finished.session.durationSeconds, 2700)
assert.equal(loadActiveWorkout(memory), null)
assert.equal(loadWorkoutHistory(memory).length, 1)
assert.equal(loadWorkoutHistory(memory)[0].exercises[0].sets[3].completed, false)
assert.equal(getWorkoutVolume(loadWorkoutHistory(memory)[0]), 400)
assert.equal(finishWorkout(edited, new Date('2026-12-28T08:45:00.000Z'), memory).ok, true)
assert.equal(loadWorkoutHistory(memory).length, 1)

const second = createWorkoutSession(monday, new Date('2026-12-29T08:00:00.000Z'))
saveActiveWorkout(second, memory, { allowCreate: true })
const completedSecond = finishWorkout(second, new Date('2026-12-29T09:00:00.000Z'), memory)
assert.equal(completedSecond.ok, true)
assert.equal(loadWorkoutHistory(memory).length, 2)
const conflicting = createWorkoutSession(monday, new Date('2026-12-30T08:00:00.000Z'))
assert.equal(saveActiveWorkout(conflicting, memory, { allowCreate: true }), true)
assert.equal(saveActiveWorkout(edited, memory), false)
assert.equal(loadActiveWorkout(memory).id, conflicting.id)

const removeFailsOnceStorage = {
  values: new Map([[ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(edited)]]),
  removalFailed: false,
  getItem(key) { return this.values.get(key) ?? null },
  setItem(key, value) { this.values.set(key, String(value)) },
  removeItem(key) {
    if (!this.removalFailed) {
      this.removalFailed = true
      throw new Error('temporary removal failure')
    }
    this.values.delete(key)
  },
}
assert.equal(finishWorkout(edited, new Date('2026-12-28T08:45:00.000Z'), removeFailsOnceStorage).ok, false)
assert.equal(loadWorkoutHistory(removeFailsOnceStorage).length, 1)
assert.equal(loadActiveWorkout(removeFailsOnceStorage).id, edited.id)
assert.equal(finishWorkout(edited, new Date('2026-12-28T08:45:00.000Z'), removeFailsOnceStorage).ok, true)
assert.equal(loadWorkoutHistory(removeFailsOnceStorage).length, 1)
assert.equal(loadActiveWorkout(removeFailsOnceStorage), null)
assert.equal(finishWorkout(edited, new Date('2026-12-30T09:00:00.000Z'), memory).ok, true)
const staleSession = createWorkoutSession(monday, new Date('2026-12-30T08:30:00.000Z'))
assert.equal(finishWorkout(staleSession, new Date('2026-12-30T09:00:00.000Z'), memory).ok, false)
assert.equal(loadActiveWorkout(memory).id, conflicting.id)

const malformed = new MemoryStorage()
malformed.setItem(ACTIVE_WORKOUT_STORAGE_KEY, '{bad json')
malformed.setItem(WORKOUT_HISTORY_STORAGE_KEY, '{bad json')
assert.equal(loadActiveWorkout(malformed), null)
assert.deepEqual(loadWorkoutHistory(malformed), [])

const invalidStored = new MemoryStorage()
invalidStored.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify({ ...firstSession, version: 2 }))
assert.equal(loadActiveWorkout(invalidStored), null)

const failingStorage = {
  values: new Map([[ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(edited)]]),
  getItem(key) { return this.values.get(key) ?? null },
  setItem(key, value) {
    if (key === WORKOUT_HISTORY_STORAGE_KEY) throw new Error('quota exceeded')
    this.values.set(key, String(value))
  },
  removeItem(key) { this.values.delete(key) },
}
assert.equal(finishWorkout(edited, new Date('2026-12-28T09:00:00.000Z'), failingStorage).ok, false)
assert.ok(failingStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY))

const thursdayRoutine = { days: Array.from({ length: 7 }, (_, index) => ({
  dayId: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'][index],
  title: '', isRestDay: false, exercises: [],
})) }
assert.equal(getRoutineDayForDate(new Date(2026, 11, 31), thursdayRoutine).dayId, 'thursday')

console.log('Workout validation passed: session snapshots and IDs, blank sets, weight/reps rules, completion/reopen, extra sets, supported/unsupported progress, volume, history persistence and retry safety, malformed storage recovery, failed completion preservation, and local date mapping.')
