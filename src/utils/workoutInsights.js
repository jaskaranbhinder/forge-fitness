import { getLocalDateKey } from './dates.js'
import { getExerciseById } from './exercises.js'
import { getHistoryDateRange, getWorkoutLocalDateKey, readWorkoutHistory } from './workoutHistory.js'
import { isSupportedWorkoutExercise, isValidReps, isValidWeight, validateCompletedWorkout } from './workouts.js'
import { getCalendarConsistency } from './workoutCalendar.js'

function sessionsFrom(history) {
  return Array.isArray(history) ? history.filter((session) => validateCompletedWorkout(session)) : readWorkoutHistory()
}

export function getExternalVolume(session) {
  let total = 0
  for (const item of session?.exercises ?? []) {
    const exercise = getExerciseById(item.exerciseId)
    if (!exercise || exercise.trackingType !== 'weight_reps' || exercise.equipment === 'bodyweight' || !isSupportedWorkoutExercise(item.exerciseId)) continue
    for (const set of item.sets ?? []) {
      if (set.completed === true && isValidWeight(set.weightKg) && isValidReps(set.reps)) total += set.weightKg * set.reps
    }
  }
  return Math.round((total + Number.EPSILON) * 100) / 100
}

function getCurrentWeekRange(referenceDate) {
  return getHistoryDateRange('this-week', referenceDate)
}

function sumVolume(sessions) {
  return Math.round((sessions.reduce((total, session) => total + getExternalVolume(session), 0) + Number.EPSILON) * 100) / 100
}

export function getWorkoutInsights(history, referenceDate = new Date()) {
  const sessions = sessionsFrom(history)
  const today = getLocalDateKey(referenceDate)
  const start30 = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - 29, 12)
  const start30Key = getLocalDateKey(start30)
  const last30 = sessions.filter((session) => {
    const date = getWorkoutLocalDateKey(session)
    return date && date >= start30Key && date <= today
  })
  const currentRange = getCurrentWeekRange(referenceDate)
  const currentWeek = sessions.filter((session) => {
    const date = getWorkoutLocalDateKey(session)
    return date && date >= currentRange.start && date <= currentRange.end
  })
  const previousRange = getHistoryDateRange('last-week', referenceDate)
  const previousWeek = sessions.filter((session) => {
    const date = getWorkoutLocalDateKey(session)
    return date && date >= previousRange.start && date <= previousRange.end
  })
  const activeWeeks = new Set(sessions.map((session) => getWorkoutLocalDateKey(session)).filter(Boolean).map((date) => {
    const [year, month, day] = date.split('-').map(Number)
    const value = new Date(year, month - 1, day, 12)
    value.setDate(value.getDate() - ((value.getDay() + 6) % 7))
    return getLocalDateKey(value)
  }))
  const earliestDate = sessions.map(getWorkoutLocalDateKey).filter(Boolean).sort()[0] ?? null
  const exerciseCounts = new Map()
  const weekdayCounts = Array(7).fill(0)
  for (const session of sessions) {
    const key = getWorkoutLocalDateKey(session)
    if (!key) continue
    const [year, month, day] = key.split('-').map(Number)
    weekdayCounts[(new Date(year, month - 1, day, 12).getDay() + 6) % 7] += 1
    const unique = new Set()
    for (const item of session.exercises ?? []) {
      if (!getExerciseById(item.exerciseId) || !isSupportedWorkoutExercise(item.exerciseId)) continue
      if ((item.sets ?? []).some((set) => set.completed === true && isValidWeight(set.weightKg) && isValidReps(set.reps))) unique.add(item.exerciseId)
    }
    for (const exerciseId of unique) exerciseCounts.set(exerciseId, (exerciseCounts.get(exerciseId) ?? 0) + 1)
  }
  const exerciseFrequency = [...exerciseCounts.entries()].map(([exerciseId, count]) => ({ exerciseId, name: getExerciseById(exerciseId).name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name) || left.exerciseId.localeCompare(right.exerciseId))
  const currentVolumeKg = sumVolume(currentWeek)
  const previousVolumeKg = sumVolume(previousWeek)
  const consistency = getCalendarConsistency(sessions, referenceDate)
  const messages = []
  if (!sessions.length) messages.push('Complete a workout to start building training insights from your history.')
  else {
    messages.push(`You've completed ${currentWeek.length} ${currentWeek.length === 1 ? 'workout' : 'workouts'} this week.`)
    if (previousVolumeKg > 0 && currentVolumeKg !== previousVolumeKg) messages.push(`Your recorded external-load volume ${currentVolumeKg > previousVolumeKg ? 'increased' : 'decreased'} compared with last week.`)
    if (consistency.currentStreak) messages.push(`Your current active-week streak is ${consistency.currentStreak} ${consistency.currentStreak === 1 ? 'week' : 'weeks'}.`)
    if (sessions.length < 3) messages.push('Complete more workouts to unlock additional insights.')
  }
  return {
    workoutCount: sessions.length,
    currentWeekWorkouts: currentWeek.length,
    last30DayWorkouts: last30.length,
    activeDays: consistency.activeDays,
    averageWorkoutsPerActiveWeek: activeWeeks.size ? sessions.length / activeWeeks.size : 0,
    activeWeekCount: activeWeeks.size,
    availablePeriodStart: earliestDate,
    currentWeekVolumeKg: currentVolumeKg,
    previousWeekVolumeKg: previousVolumeKg,
    volumeDifferencePercent: previousVolumeKg > 0 ? ((currentVolumeKg - previousVolumeKg) / previousVolumeKg) * 100 : null,
    exerciseFrequency,
    weekdayCounts,
    currentStreak: consistency.currentStreak,
    longestStreak: consistency.longestStreak,
    messages,
  }
}
