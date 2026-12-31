import { getExerciseById } from './exercises.js'
import { getLocalDateKey } from './dates.js'
import { isSupportedWorkoutExercise, isValidReps, isValidWeight, loadWorkoutHistory } from './workouts.js'

function isValidFinishedAt(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function validCompletedSet(set) {
  return Boolean(set?.completed && isValidWeight(set.weightKg) && isValidReps(set.reps))
}

function roundVolume(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function toExerciseSession(session, item) {
  const completedSets = item.sets.filter(validCompletedSet).map((set) => ({
    id: set.id,
    setNumber: set.setNumber,
    weightKg: Number(set.weightKg),
    reps: Number(set.reps),
    completedAt: set.completedAt,
  }))
  const incompleteSets = item.sets.flatMap((set, index) => validCompletedSet(set) ? [] : [{
    id: set?.id ?? `invalid-set-${index + 1}`,
    setNumber: set?.setNumber ?? index + 1,
    weightKg: set?.weightKg ?? null,
    reps: set?.reps ?? null,
  }])
  const volumeKg = roundVolume(completedSets.reduce((total, set) => total + set.weightKg * set.reps, 0))

  return {
    sessionId: session.id,
    workoutTitle: session.title,
    finishedAt: session.finishedAt,
    localDate: getLocalDateKey(new Date(session.finishedAt)),
    exerciseId: item.exerciseId,
    sessionExerciseId: item.id,
    plannedSets: item.plannedSets,
    completedSets,
    incompleteSets,
    volumeKg,
  }
}

export function extractExerciseSessions(exerciseId, sessions = loadWorkoutHistory()) {
  const exercise = getExerciseById(exerciseId)
  if (!exercise || !isSupportedWorkoutExercise(exerciseId)) return []

  const seenSessionIds = new Set()
  return sessions
    .filter((session) => session?.status === 'completed' && isValidFinishedAt(session.finishedAt))
    .flatMap((session) => {
      if (typeof session.id !== 'string' || !session.id || seenSessionIds.has(session.id)) return []
      const item = session.exercises?.find((candidate) => candidate?.exerciseId === exerciseId)
      if (!item || !Array.isArray(item.sets)) return []
      seenSessionIds.add(session.id)
      return [toExerciseSession(session, item)]
    })
    .sort((left, right) => Date.parse(right.finishedAt) - Date.parse(left.finishedAt)
      || left.sessionId.localeCompare(right.sessionId))
}

export function getValidExerciseSessions(exerciseSessions) {
  return exerciseSessions.filter((session) => session.completedSets.length > 0)
}

export function getExercisePerformanceStats(exerciseSessions) {
  const performedSessions = getValidExerciseSessions(exerciseSessions)
  const allSets = performedSessions.flatMap((session) => session.completedSets.map((set) => ({ ...set, session })))
  const heaviestSet = allSets.slice().sort((left, right) => right.weightKg - left.weightKg
    || right.reps - left.reps
    || Date.parse(right.session.finishedAt) - Date.parse(left.session.finishedAt))[0] ?? null
  const bestVolumeSession = performedSessions.slice().sort((left, right) => right.volumeKg - left.volumeKg
    || Date.parse(right.finishedAt) - Date.parse(left.finishedAt))[0] ?? null
  const totalReps = allSets.reduce((total, set) => total + set.reps, 0)
  const totalVolumeKg = roundVolume(performedSessions.reduce((total, session) => total + session.volumeKg, 0))

  return {
    timesPerformed: performedSessions.length,
    lastPerformed: performedSessions[0] ?? null,
    heaviestSet: heaviestSet ? {
      weightKg: heaviestSet.weightKg,
      reps: heaviestSet.reps,
      finishedAt: heaviestSet.session.finishedAt,
      sessionId: heaviestSet.session.sessionId,
    } : null,
    highestVolumeSession: bestVolumeSession,
    completedSetCount: allSets.length,
    averageReps: allSets.length ? Math.round((totalReps / allSets.length) * 10) / 10 : null,
    totalVolumeKg,
    allSets,
  }
}

function localDayStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function getExerciseTrend(exerciseSessions, { metric = 'weight', range = 'all', today = new Date() } = {}) {
  const validSessions = getValidExerciseSessions(exerciseSessions)
  const start = localDayStart(today)
  if (range === '30-days') start.setDate(start.getDate() - 29)
  if (range === '90-days') start.setDate(start.getDate() - 89)
  const startKey = range === 'all' ? null : getLocalDateKey(start)

  return validSessions
    .filter((session) => !startKey || session.localDate >= startKey)
    .map((session) => ({
      sessionId: session.sessionId,
      date: session.localDate,
      finishedAt: session.finishedAt,
      value: metric === 'volume'
        ? session.volumeKg
        : Math.max(...session.completedSets.map((set) => set.weightKg)),
      completedSets: session.completedSets.length,
    }))
    .sort((left, right) => Date.parse(left.finishedAt) - Date.parse(right.finishedAt)
      || left.sessionId.localeCompare(right.sessionId))
}

export function getRecentlyPerformedExercises(sessions = loadWorkoutHistory(), limit = 5) {
  const latestByExercise = new Map()
  for (const session of sessions) {
    if (session?.status !== 'completed' || !isValidFinishedAt(session.finishedAt)) continue
    for (const item of session.exercises ?? []) {
      if (!item || !getExerciseById(item.exerciseId) || !isSupportedWorkoutExercise(item.exerciseId)
        || !Array.isArray(item.sets) || !item.sets.some(validCompletedSet)) continue
      const latest = latestByExercise.get(item.exerciseId)
      if (!latest || Date.parse(session.finishedAt) > Date.parse(latest.finishedAt)) {
        latestByExercise.set(item.exerciseId, { exerciseId: item.exerciseId, finishedAt: session.finishedAt })
      }
    }
  }
  return [...latestByExercise.values()]
    .sort((left, right) => Date.parse(right.finishedAt) - Date.parse(left.finishedAt)
      || left.exerciseId.localeCompare(right.exerciseId))
    .slice(0, limit)
    .map((item) => ({ ...item, exercise: getExerciseById(item.exerciseId) }))
}

export { validCompletedSet }
