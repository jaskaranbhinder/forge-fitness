import assert from 'node:assert/strict'
import {
  ACTIVE_WORKOUT_STORAGE_KEY,
  WORKOUT_HISTORY_STORAGE_KEY,
  createWorkoutSession,
  loadActiveWorkout,
  loadWorkoutHistory,
  saveActiveWorkout,
  saveWorkoutHistory,
} from '../src/utils/workouts.js'
import { createEmptyWeeklyRoutine, loadWeeklyRoutine, saveWeeklyRoutine } from '../src/utils/routine.js'
import { getLocalDateKey } from '../src/utils/dates.js'
import {
  deleteCompletedWorkout,
  filterWorkoutHistory,
  formatWorkoutDate,
  getCalendarCells,
  getCompletedWorkoutById,
  getHistoryDateRange,
  getWorkoutHistoryStats,
  getWorkoutLocalDateKey,
  groupWorkoutsByLocalDate,
  shiftCalendarMonth,
  sortCompletedWorkouts,
} from '../src/utils/workoutHistory.js'

class MemoryStorage {
  values = new Map()
  getItem(key) { return this.values.get(key) ?? null }
  setItem(key, value) { this.values.set(key, String(value)) }
  removeItem(key) { this.values.delete(key) }
}

function makeWorkout({ date, durationSeconds = 1800, title = 'History test', sets = [], exerciseId = 'barbell-bench-press' }) {
  const finished = new Date(date)
  const started = new Date(finished.getTime() - durationSeconds * 1000)
  const session = createWorkoutSession({
    dayId: 'monday',
    title,
    isRestDay: false,
    exercises: [{ exerciseId, plannedSets: 3 }],
  }, started)
  session.id = `history-${title.toLowerCase().replaceAll(' ', '-')}-${finished.getTime()}`
  session.status = 'completed'
  session.finishedAt = finished.toISOString()
  session.durationSeconds = durationSeconds
  const item = session.exercises[0]
  for (const [index, [weightKg, reps, completed = true]] of sets.entries()) {
    item.sets[index] = {
      ...item.sets[index],
      weightKg,
      reps,
      completed,
      completedAt: completed ? started.toISOString() : null,
    }
  }
  return session
}

const mondayOne = new Date(2026, 5, 1, 0, 15)
const sameDayTwo = new Date(2026, 5, 1, 18, 0)
const tuesday = new Date(2026, 5, 2, 12, 0)
const sundayBefore = new Date(2026, 4, 31, 18, 0)
const juneEnd = new Date(2026, 5, 30, 23, 0)
const mayEnd = new Date(2026, 4, 31, 20, 0)
const one = makeWorkout({ date: mondayOne, durationSeconds: 3600, title: 'Early session', sets: [[40, 10], [25, 8, false]] })
const two = makeWorkout({ date: sameDayTwo, durationSeconds: 1800, title: 'Later session', sets: [[12.5, 8], [7.5, 12]] })
const three = makeWorkout({ date: tuesday, durationSeconds: 1800, title: 'Zero load session', sets: [[0, 15]] })
const beforeWeek = makeWorkout({ date: sundayBefore, title: 'Previous Sunday', sets: [[20, 10]] })
const lastJuneDay = makeWorkout({ date: juneEnd, title: 'Month end', sets: [[20, 10]] })
const lastMayDay = makeWorkout({ date: mayEnd, title: 'Previous month', sets: [[20, 10]] })
const sessions = [two, beforeWeek, one, lastJuneDay, three, lastMayDay]

assert.deepEqual(sortCompletedWorkouts([]), [])
assert.equal(getCompletedWorkoutById('not-here', sessions), null)
assert.equal(getCompletedWorkoutById(one.id, sessions)?.id, one.id)
assert.ok(sortCompletedWorkouts(sessions)[0].finishedAt >= sortCompletedWorkouts(sessions)[1].finishedAt)
const equalTimeA = { ...one, id: 'same-time-a' }
const equalTimeB = { ...one, id: 'same-time-b' }
assert.deepEqual(sortCompletedWorkouts([equalTimeB, equalTimeA]).map(({ id }) => id), ['same-time-a', 'same-time-b'])
assert.equal(getWorkoutLocalDateKey(one), getLocalDateKey(new Date(one.finishedAt)))
assert.equal(formatWorkoutDate(one), new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(2026, 5, 1)))

const grouped = groupWorkoutsByLocalDate(sessions)
assert.equal(grouped.get(getWorkoutLocalDateKey(one)).length, 2)
assert.equal(grouped.get(getWorkoutLocalDateKey(three)).length, 1)

const weekRange = getHistoryDateRange('this-week', new Date(2026, 5, 3, 11))
assert.deepEqual(weekRange, { start: '2026-06-01', end: '2026-06-07' })
assert.deepEqual(getHistoryDateRange('last-week', new Date(2026, 5, 3)), { start: '2026-05-25', end: '2026-05-31' })
assert.deepEqual(getHistoryDateRange('this-month', new Date(2026, 5, 3)), { start: '2026-06-01', end: '2026-06-30' })
assert.deepEqual(getHistoryDateRange('last-month', new Date(2026, 0, 3)), { start: '2025-12-01', end: '2025-12-31' })
assert.equal(filterWorkoutHistory(sessions, { period: 'this-week', referenceDate: new Date(2026, 5, 3) }).length, 3)
assert.equal(filterWorkoutHistory(sessions, { period: 'last-week', referenceDate: new Date(2026, 5, 3) }).length, 2)
assert.equal(filterWorkoutHistory(sessions, { period: 'this-month', referenceDate: new Date(2026, 5, 3) }).length, 4)
assert.equal(filterWorkoutHistory(sessions, { period: 'last-month', referenceDate: new Date(2026, 5, 3) }).length, 2)
assert.equal(filterWorkoutHistory(sessions).length, sessions.length)

const allStats = getWorkoutHistoryStats([one, two, three])
assert.equal(allStats.workoutCount, 3)
assert.equal(allStats.trainingDayCount, 2)
assert.equal(allStats.completedSets, 4)
assert.equal(allStats.supportedSets, 9)
assert.equal(allStats.totalVolume, 590)
assert.equal(allStats.totalDurationSeconds, 7200)
assert.equal(allStats.averageDurationSeconds, 2400)
assert.equal(allStats.completionRate, (4 / 9) * 100)
assert.equal(getWorkoutHistoryStats([]).completionRate, 0)
assert.equal(getWorkoutHistoryStats([]).averageDurationSeconds, 0)
assert.equal(getWorkoutHistoryStats([makeWorkout({ date: mondayOne, exerciseId: 'plank', sets: [] })]).totalVolume, 0)

const juneCalendar = getCalendarCells(2026, 5, [one, two, three], new Date(2026, 5, 1))
assert.equal(juneCalendar[0].dayNumber, 1)
assert.equal(juneCalendar[0].dateKey, '2026-06-01')
assert.equal(juneCalendar[0].workoutCount, 2)
assert.equal(juneCalendar[0].isToday, true)
assert.equal(juneCalendar[1].workoutCount, 1)
const leapCalendar = getCalendarCells(2024, 1, [], new Date(2024, 1, 29))
assert.equal(leapCalendar.filter(Boolean).length, 29)
assert.equal(leapCalendar.find((cell) => cell?.dayNumber === 29).isToday, true)
assert.equal(getCalendarCells(2026, 5, [], new Date(2026, 5, 1))[0].dayNumber, 1)
assert.deepEqual(shiftCalendarMonth({ year: 2025, month: 11 }, 1), { year: 2026, month: 0 })
assert.deepEqual(shiftCalendarMonth({ year: 2026, month: 0 }, -1), { year: 2025, month: 11 })

const storage = new MemoryStorage()
assert.deepEqual(loadWorkoutHistory(storage), [])
const routine = createEmptyWeeklyRoutine()
routine.days[0] = { dayId: 'monday', title: 'Keep routine', isRestDay: false, exercises: [{ exerciseId: 'barbell-bench-press', plannedSets: 3 }] }
assert.equal(saveWeeklyRoutine(routine, storage), true)
const activeDay = { ...routine.days[0], title: 'Active stays' }
const active = createWorkoutSession(activeDay, new Date(2026, 5, 1, 9))
assert.equal(saveActiveWorkout(active, storage, { allowCreate: true }), true)
assert.equal(saveWorkoutHistory([one, two, three], storage), true)
assert.equal(loadWorkoutHistory(storage).length, 3)
assert.equal(loadActiveWorkout(storage).id, active.id)
assert.equal(getCompletedWorkoutById(one.id, loadWorkoutHistory(storage)).id, one.id)

const deleted = deleteCompletedWorkout(one.id, storage)
assert.equal(deleted.ok, true)
assert.equal(deleted.history.length, 2)
assert.equal(loadWorkoutHistory(storage).some((session) => session.id === one.id), false)
assert.equal(loadWorkoutHistory(storage).some((session) => session.id === two.id), true)
assert.equal(loadActiveWorkout(storage).id, active.id)
assert.equal(loadWeeklyRoutine(storage).days[0].title, 'Keep routine')
assert.equal(deleteCompletedWorkout('missing-session', storage).reason, 'not-found')
assert.equal(deleteCompletedWorkout('', storage).ok, false)

const malformed = new MemoryStorage()
malformed.setItem(WORKOUT_HISTORY_STORAGE_KEY, '{broken')
assert.deepEqual(loadWorkoutHistory(malformed), [])
const wrongVersion = new MemoryStorage()
wrongVersion.setItem(WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify({ version: 2, sessions: [one] }))
assert.deepEqual(loadWorkoutHistory(wrongVersion), [])

const duplicateHistory = new MemoryStorage()
duplicateHistory.setItem(WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, sessions: [one, one] }))
assert.equal(loadWorkoutHistory(duplicateHistory).length, 1)
assert.equal(saveWorkoutHistory([one, one], duplicateHistory), false)

const failingStorage = {
  values: new Map([[WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, sessions: [one, two] })], [ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(active)]]),
  getItem(key) { return this.values.get(key) ?? null },
  setItem(key, value) {
    if (key === WORKOUT_HISTORY_STORAGE_KEY) throw new Error('quota')
    this.values.set(key, value)
  },
}
assert.deepEqual(deleteCompletedWorkout(one.id, failingStorage), { ok: false, reason: 'storage' })
assert.equal(loadWorkoutHistory(failingStorage).length, 2)
assert.equal(loadActiveWorkout(failingStorage).id, active.id)
const unreadableStorage = { getItem() { throw new Error('unavailable') } }
assert.deepEqual(deleteCompletedWorkout(one.id, unreadableStorage), { ok: false, reason: 'storage' })

console.log('History validation passed: sorting and lookup, local date grouping, inclusive Monday-first periods, month/year boundaries, aggregate stats, supported volume and incomplete exclusion, leap-year calendar data, same-day counts, routine/active isolation, invalid storage, and safe single-record deletion.')
