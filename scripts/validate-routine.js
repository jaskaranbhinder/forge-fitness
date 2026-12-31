import assert from 'node:assert/strict'
import {
  addExercisesToDay,
  createEmptyWeeklyRoutine,
  getRoutineDay,
  getRoutineDayForDate,
  getTotalPlannedSets,
  loadWeeklyRoutine,
  MAX_PLANNED_SETS,
  MIN_PLANNED_SETS,
  moveExerciseInDay,
  removeExerciseFromDay,
  ROUTINE_STORAGE_KEY,
  saveWeeklyRoutine,
  setDayRestMode,
  setPlannedSets,
  validateWeeklyRoutine,
} from '../src/utils/routine.js'

const routine = createEmptyWeeklyRoutine()
assert.equal(validateWeeklyRoutine(routine).valid, true, 'empty routine should be valid')
assert.equal(routine.days.length, 7, 'routine should contain seven days')
assert.deepEqual(routine.days.map(({ dayId }) => dayId), [
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
], 'days should be Monday through Sunday')
assert.equal(getRoutineDay(routine, 'sunday').isRestDay, true, 'Sunday should start as a rest day')

let monday = getRoutineDay(routine, 'monday')
monday = addExercisesToDay(monday, ['barbell-bench-press', 'lat-pulldown', 'missing-exercise'])
assert.deepEqual(monday.exercises, [
  { exerciseId: 'barbell-bench-press', plannedSets: 3 },
  { exerciseId: 'lat-pulldown', plannedSets: 3 },
], 'adding exercises should use valid IDs and default to three sets')
monday = addExercisesToDay(monday, ['barbell-bench-press'])
assert.equal(monday.exercises.length, 2, 'duplicate exercises should not be added')
assert.equal(getTotalPlannedSets(monday), 6, 'planned sets should total correctly')

monday = setPlannedSets(monday, 'barbell-bench-press', MIN_PLANNED_SETS)
assert.equal(monday.exercises[0].plannedSets, MIN_PLANNED_SETS, 'minimum planned sets should be accepted')
const unchangedAfterInvalidSets = setPlannedSets(monday, 'barbell-bench-press', 0)
assert.equal(unchangedAfterInvalidSets, monday, 'out-of-range planned sets should be rejected')
monday = setPlannedSets(monday, 'barbell-bench-press', MAX_PLANNED_SETS)
assert.equal(monday.exercises[0].plannedSets, MAX_PLANNED_SETS, 'maximum planned sets should be accepted')

monday = moveExerciseInDay(monday, 'lat-pulldown', -1)
assert.equal(monday.exercises[0].exerciseId, 'lat-pulldown', 'exercise order should change')
monday = removeExerciseFromDay(monday, 'lat-pulldown')
assert.equal(monday.exercises.length, 1, 'exercise removal should work')

const restDay = setDayRestMode(monday, true)
assert.equal(restDay.isRestDay, true, 'rest-day transition should set the state')
assert.equal(restDay.exercises.length, 0, 'rest-day transition should clear the day draft')
assert.equal(setDayRestMode(restDay, false).isRestDay, false, 'rest day should return to a training day')

const invalidExerciseRoutine = createEmptyWeeklyRoutine()
invalidExerciseRoutine.days[0].exercises = [{ exerciseId: 'not-in-database', plannedSets: 3 }]
assert.equal(validateWeeklyRoutine(invalidExerciseRoutine).valid, false, 'unknown exercise IDs should be rejected')
const outOfOrderRoutine = createEmptyWeeklyRoutine()
const firstDay = outOfOrderRoutine.days[0]
outOfOrderRoutine.days[0] = outOfOrderRoutine.days[1]
outOfOrderRoutine.days[1] = firstDay
assert.equal(validateWeeklyRoutine(outOfOrderRoutine).valid, false, 'day order should be validated')

assert.equal(getRoutineDayForDate(new Date(2026, 11, 28), routine).dayId, 'monday', 'Monday dates should map to Monday')
assert.equal(getRoutineDayForDate(new Date(2026, 11, 27), routine).dayId, 'sunday', 'Sunday dates should map to Sunday')

const values = new Map()
const mockStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
}
assert.equal(saveWeeklyRoutine(routine, mockStorage), true, 'valid routine should save')
assert.equal(values.has(ROUTINE_STORAGE_KEY), true, 'routine should use a versioned storage key')
assert.deepEqual(loadWeeklyRoutine(mockStorage), routine, 'routine should reload from serialized storage')
values.set(ROUTINE_STORAGE_KEY, '{not valid json')
assert.equal(validateWeeklyRoutine(loadWeeklyRoutine(mockStorage)).valid, true, 'malformed storage should recover to an empty valid routine')
assert.deepEqual(loadWeeklyRoutine(null), createEmptyWeeklyRoutine(), 'unavailable storage should use an empty routine')
assert.equal(saveWeeklyRoutine(routine, null), false, 'unavailable storage should report save failure')

console.log('Routine validation passed: seven-day structure, day order, exercise references, duplicates, ordering, set bounds, totals, rest transitions, date mapping, and storage recovery.')
