import { getLocalDateKey } from './dates.js'
import { readWorkoutHistory } from './workoutHistory.js'
import { validateCompletedWorkout } from './workouts.js'

function dateOrdinal(key) {
  const [year, month, day] = key.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000)
}

export function getMondayWeekKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return getLocalDateKey(date)
}

export function getCalendarConsistency(history, referenceDate = new Date()) {
  const sessions = readWorkoutHistoryFromInput(history)
  const countsByDate = new Map()
  const activeWeeks = new Set()
  for (const session of sessions) {
    const dateKey = getLocalDateKey(new Date(session.finishedAt))
    countsByDate.set(dateKey, (countsByDate.get(dateKey) ?? 0) + 1)
    activeWeeks.add(getMondayWeekKey(dateKey))
  }
  const currentWeek = getMondayWeekKey(getLocalDateKey(referenceDate))
  const previousWeekDate = new Date(`${currentWeek}T12:00:00`)
  previousWeekDate.setDate(previousWeekDate.getDate() - 7)
  const previousWeek = getLocalDateKey(previousWeekDate)
  let currentStreak = 0
  let cursor = activeWeeks.has(currentWeek) ? currentWeek : activeWeeks.has(previousWeek) ? previousWeek : null
  while (cursor && activeWeeks.has(cursor)) {
    currentStreak += 1
    const date = new Date(`${cursor}T12:00:00`)
    date.setDate(date.getDate() - 7)
    cursor = getLocalDateKey(date)
  }
  const orderedWeeks = [...activeWeeks].sort()
  let longestStreak = 0
  let run = 0
  let previousOrdinal = null
  for (const week of orderedWeeks) {
    const ordinal = dateOrdinal(week)
    run = previousOrdinal !== null && ordinal - previousOrdinal === 7 ? run + 1 : 1
    previousOrdinal = ordinal
    longestStreak = Math.max(longestStreak, run)
  }
  return { completedWorkouts: sessions.length, activeDays: countsByDate.size, countsByDate, currentWeek, currentWeekWorkouts: sessions.filter((session) => getMondayWeekKey(getLocalDateKey(new Date(session.finishedAt))) === currentWeek).length, currentStreak, longestStreak }
}

function readWorkoutHistoryFromInput(history) {
  if (history === undefined) return readWorkoutHistory()
  return Array.isArray(history) ? history.filter((session) => validateCompletedWorkout(session)) : []
}
