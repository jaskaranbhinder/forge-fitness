import {
  WORKOUT_HISTORY_STORAGE_KEY,
  getWorkoutProgress,
  getWorkoutVolume,
  loadWorkoutHistory,
  saveWorkoutHistory,
} from './workouts.js'
import { getLocalDateKey } from './dates.js'

function localDateFromKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function dateKeyFromValue(value) {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? getLocalDateKey(date) : null
}

export function getWorkoutLocalDateKey(session) {
  return dateKeyFromValue(session?.finishedAt)
}

export function sortCompletedWorkouts(sessions) {
  return sessions.slice().sort((left, right) => {
    const timeDifference = Date.parse(right.finishedAt) - Date.parse(left.finishedAt)
    return timeDifference || left.id.localeCompare(right.id)
  })
}

export function getCompletedWorkoutById(sessionId, sessions = loadWorkoutHistory()) {
  return sessions.find((session) => session.id === sessionId) ?? null
}

export function groupWorkoutsByLocalDate(sessions) {
  const grouped = new Map()
  for (const session of sortCompletedWorkouts(sessions)) {
    const dateKey = getWorkoutLocalDateKey(session)
    if (!dateKey) continue
    const daySessions = grouped.get(dateKey) ?? []
    daySessions.push(session)
    grouped.set(dateKey, daySessions)
  }
  return grouped
}

export function getHistoryDateRange(period, referenceDate = new Date()) {
  const reference = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
  const weekdayOffset = (reference.getDay() + 6) % 7
  const thisMonday = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() - weekdayOffset)

  if (period === 'this-week') {
    return {
      start: getLocalDateKey(thisMonday),
      end: getLocalDateKey(new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() + 6)),
    }
  }
  if (period === 'last-week') {
    const lastMonday = new Date(thisMonday.getFullYear(), thisMonday.getMonth(), thisMonday.getDate() - 7)
    return {
      start: getLocalDateKey(lastMonday),
      end: getLocalDateKey(new Date(lastMonday.getFullYear(), lastMonday.getMonth(), lastMonday.getDate() + 6)),
    }
  }
  if (period === 'this-month') {
    return {
      start: getLocalDateKey(new Date(reference.getFullYear(), reference.getMonth(), 1)),
      end: getLocalDateKey(new Date(reference.getFullYear(), reference.getMonth() + 1, 0)),
    }
  }
  if (period === 'last-month') {
    return {
      start: getLocalDateKey(new Date(reference.getFullYear(), reference.getMonth() - 1, 1)),
      end: getLocalDateKey(new Date(reference.getFullYear(), reference.getMonth(), 0)),
    }
  }
  return null
}

export function filterWorkoutHistory(sessions, { period = 'all', referenceDate = new Date() } = {}) {
  const sorted = sortCompletedWorkouts(sessions)
  const range = getHistoryDateRange(period, referenceDate)
  if (!range) return sorted
  return sorted.filter((session) => {
    const dateKey = getWorkoutLocalDateKey(session)
    return dateKey && dateKey >= range.start && dateKey <= range.end
  })
}

export function getWorkoutHistoryStats(sessions) {
  let completedSets = 0
  let supportedSets = 0
  let totalVolume = 0
  let totalDurationSeconds = 0
  let durationSessionCount = 0
  const trainingDates = new Set()

  for (const session of sessions) {
    const dateKey = getWorkoutLocalDateKey(session)
    if (dateKey) trainingDates.add(dateKey)
    const progress = getWorkoutProgress(session)
    completedSets += progress.completedSets
    supportedSets += progress.totalSets
    totalVolume += getWorkoutVolume(session)
    if (Number.isFinite(session.durationSeconds) && session.durationSeconds >= 0) {
      totalDurationSeconds += session.durationSeconds
      durationSessionCount += 1
    }
  }

  totalVolume = Math.round((totalVolume + Number.EPSILON) * 100) / 100
  return {
    workoutCount: sessions.length,
    trainingDayCount: trainingDates.size,
    completedSets,
    supportedSets,
    totalVolume,
    totalDurationSeconds,
    averageDurationSeconds: durationSessionCount ? Math.round(totalDurationSeconds / durationSessionCount) : 0,
    completionRate: supportedSets ? (completedSets / supportedSets) * 100 : 0,
  }
}

export function getCalendarCells(year, monthIndex, sessions, today = new Date()) {
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
  const countsByDate = new Map()
  for (const session of sessions) {
    const dateKey = getWorkoutLocalDateKey(session)
    if (dateKey) countsByDate.set(dateKey, (countsByDate.get(dateKey) ?? 0) + 1)
  }
  const todayKey = getLocalDateKey(today)

  return Array.from({ length: cellCount }, (_, index) => {
    const dayNumber = index - firstWeekday + 1
    if (dayNumber < 1 || dayNumber > daysInMonth) return null
    const dateKey = getLocalDateKey(new Date(year, monthIndex, dayNumber))
    return {
      dateKey,
      dayNumber,
      workoutCount: countsByDate.get(dateKey) ?? 0,
      isToday: dateKey === todayKey,
    }
  })
}

export function shiftCalendarMonth({ year, month }, offset) {
  const shifted = new Date(year, month + offset, 1)
  return { year: shifted.getFullYear(), month: shifted.getMonth() }
}

export function formatWorkoutDuration(seconds) {
  const totalSeconds = Number.isFinite(seconds) && seconds >= 0 ? Math.floor(seconds) : 0
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const remainder = totalSeconds % 60
  return hours
    ? `${hours}h ${String(minutes).padStart(2, '0')}m`
    : `${minutes}m ${String(remainder).padStart(2, '0')}s`
}

export function formatWorkoutDate(session, options = { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) {
  const dateKey = getWorkoutLocalDateKey(session)
  if (!dateKey) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, options).format(localDateFromKey(dateKey))
}

function getBrowserStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function deleteCompletedWorkout(sessionId, storage = getBrowserStorage()) {
  if (!storage || typeof sessionId !== 'string' || !sessionId) return { ok: false, reason: 'storage' }
  try {
    storage.getItem(WORKOUT_HISTORY_STORAGE_KEY)
  } catch {
    return { ok: false, reason: 'storage' }
  }
  const history = loadWorkoutHistory(storage)
  if (!history.some((session) => session.id === sessionId)) return { ok: false, reason: 'not-found' }
  const remaining = history.filter((session) => session.id !== sessionId)
  if (!saveWorkoutHistory(remaining, storage)) return { ok: false, reason: 'storage' }
  return { ok: true, history: remaining }
}

export function readWorkoutHistory() {
  return sortCompletedWorkouts(loadWorkoutHistory())
}

export { WORKOUT_HISTORY_STORAGE_KEY }
