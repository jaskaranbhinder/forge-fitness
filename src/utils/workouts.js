import { getExerciseById } from './exercises.js'
import { routineDays } from '../data/routineDays.js'

export const ACTIVE_WORKOUT_STORAGE_KEY = 'forge.activeWorkout.v1'
export const WORKOUT_HISTORY_STORAGE_KEY = 'forge.workoutHistory.v1'
export const WORKOUT_VERSION = 1

function createId(prefix) {
  const uuid = globalThis.crypto?.randomUUID?.()
  return `${prefix}-${uuid ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`}`
}

function getStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function isSupportedWorkoutExercise(exerciseId) {
  const exercise = getExerciseById(exerciseId)
  return Boolean(exercise && ['weight_reps', 'reps_only'].includes(exercise.trackingType))
}

export function createWorkoutSession(day, now = new Date()) {
  if (!day || day.isRestDay || !Array.isArray(day.exercises) || !day.exercises.length) return null

  const exercises = day.exercises.map(({ exerciseId, plannedSets, plannedReps }) => {
    if (!getExerciseById(exerciseId) || !Number.isInteger(plannedSets) || plannedSets < 1 || plannedSets > 20) return null
    if (plannedReps !== null && plannedReps !== undefined && (!Number.isInteger(plannedReps) || plannedReps < 1 || plannedReps > 100)) return null
    return {
      id: createId('session-exercise'),
      exerciseId,
      plannedSets,
      ...(plannedReps == null ? {} : { plannedReps }),
      sets: Array.from({ length: plannedSets }, (_, index) => createWorkoutSet(index + 1)),
    }
  })
  if (exercises.some((exercise) => !exercise)) return null

  return {
    version: WORKOUT_VERSION,
    id: createId('workout'),
    routineDayId: day.dayId,
    title: day.title?.trim() || 'Training session',
    status: 'active',
    startedAt: now.toISOString(),
    exercises,
  }
}

export function createWorkoutSet(setNumber) {
  return {
    id: createId('set'),
    setNumber,
    weightKg: null,
    reps: null,
    completed: false,
    completedAt: null,
  }
}

export function startWorkoutSession(day, now = new Date(), storage = getStorage()) {
  if (!storage) return { ok: false, error: 'storage' }
  const existing = loadActiveWorkout(storage)
  if (existing) return { ok: true, created: false, session: existing }
  const session = createWorkoutSession(day, now)
  if (!session) return { ok: false, error: 'invalid' }
  if (!saveActiveWorkout(session, storage, { allowCreate: true })) return { ok: false, error: 'storage' }
  return { ok: true, created: true, session }
}

function isIsoDate(value) {
  return typeof value === 'string'
    && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value
}

function validSet(set, expectedNumber) {
  const structurallyValid = Boolean(set && typeof set === 'object'
    && typeof set.id === 'string' && set.id
    && set.setNumber === expectedNumber
    && (set.weightKg === null || (Number.isFinite(set.weightKg) && set.weightKg >= 0))
    && (set.reps === null || (Number.isInteger(set.reps) && set.reps >= 1))
    && typeof set.completed === 'boolean'
    && (set.completed ? isIsoDate(set.completedAt) : set.completedAt === null))
  return structurallyValid && (!set.completed || (isValidWeight(set.weightKg) && isValidReps(set.reps)))
}

function validSessionBase(session, status) {
  if (!(session && typeof session === 'object'
    && session.version === WORKOUT_VERSION
    && typeof session.id === 'string' && session.id
    && typeof session.title === 'string'
    && (session.routineDayId === null || routineDays.some(({ id }) => id === session.routineDayId))
    && session.status === status
    && isIsoDate(session.startedAt)
    && Array.isArray(session.exercises)
    && session.exercises.length > 0)) return false

  const exerciseIds = new Set()
  const sessionExerciseIds = new Set()
  const setIds = new Set()
  for (const item of session.exercises) {
    if (!(item && typeof item.id === 'string' && item.id
      && !sessionExerciseIds.has(item.id)
      && getExerciseById(item.exerciseId)
      && !exerciseIds.has(item.exerciseId)
      && (item.plannedReps === undefined || (Number.isInteger(item.plannedReps) && item.plannedReps >= 1 && item.plannedReps <= 100))
      && Number.isInteger(item.plannedSets) && item.plannedSets >= 1 && item.plannedSets <= 20
      && Array.isArray(item.sets)
      && item.sets.length >= item.plannedSets)) return false
    sessionExerciseIds.add(item.id)
    exerciseIds.add(item.exerciseId)
    for (const [index, set] of item.sets.entries()) {
      if (!validSet(set, index + 1) || setIds.has(set.id)) return false
      setIds.add(set.id)
    }
    if (!isSupportedWorkoutExercise(item.exerciseId)
      && item.sets.some((set) => set.completed || set.weightKg !== null || set.reps !== null)) return false
  }
  return true
}

export function validateActiveWorkout(session) {
  return validSessionBase(session, 'active')
}

export function validateCompletedWorkout(session) {
  return Boolean(validSessionBase(session, 'completed')
    && isIsoDate(session.finishedAt)
    && Date.parse(session.finishedAt) >= Date.parse(session.startedAt)
    && Number.isFinite(session.durationSeconds) && session.durationSeconds >= 0)
}

export function loadActiveWorkout(storage = getStorage()) {
  if (!storage) return null
  try {
    const raw = storage.getItem(ACTIVE_WORKOUT_STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw)
    return validateActiveWorkout(session) ? session : null
  } catch {
    return null
  }
}

export function saveActiveWorkout(session, storage = getStorage(), { allowCreate = false } = {}) {
  if (!storage || !validateActiveWorkout(session)) return false
  try {
    const existingRaw = storage.getItem(ACTIVE_WORKOUT_STORAGE_KEY)
    if (existingRaw) {
      let existing
      try { existing = JSON.parse(existingRaw) } catch { existing = null }
      if (validateActiveWorkout(existing) && existing.id !== session.id) return false
      if (!validateActiveWorkout(existing) && !allowCreate) return false
    } else if (!allowCreate) {
      return false
    }
    storage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(session))
    return storage.getItem(ACTIVE_WORKOUT_STORAGE_KEY) === JSON.stringify(session)
  } catch {
    return false
  }
}

export function loadWorkoutHistory(storage = getStorage()) {
  if (!storage) return []
  try {
    const raw = storage.getItem(WORKOUT_HISTORY_STORAGE_KEY)
    if (!raw) return []
    const value = JSON.parse(raw)
    if (!value || value.version !== WORKOUT_VERSION || !Array.isArray(value.sessions)) return []
    const seenIds = new Set()
    return value.sessions.filter((session) => {
      if (!validateCompletedWorkout(session) || seenIds.has(session.id)) return false
      seenIds.add(session.id)
      return true
    })
  } catch {
    return []
  }
}

export function saveWorkoutHistory(sessions, storage = getStorage()) {
  if (!storage || !Array.isArray(sessions) || !sessions.every(validateCompletedWorkout)
    || new Set(sessions.map(({ id }) => id)).size !== sessions.length) return false
  try {
    const serialized = JSON.stringify({ version: WORKOUT_VERSION, sessions })
    storage.setItem(WORKOUT_HISTORY_STORAGE_KEY, serialized)
    return storage.getItem(WORKOUT_HISTORY_STORAGE_KEY) === serialized
  } catch {
    return false
  }
}

export function updateWorkoutSet(session, exerciseSessionId, setId, updates) {
  if (!session || session.status !== 'active') return session
  return {
    ...session,
    exercises: session.exercises.map((item) => item.id !== exerciseSessionId ? item : {
      ...item,
      sets: item.sets.map((set) => set.id === setId ? { ...set, ...updates } : set),
    }),
  }
}

export function addWorkoutSet(session, exerciseSessionId) {
  if (!session || session.status !== 'active') return session
  return {
    ...session,
    exercises: session.exercises.map((item) => item.id === exerciseSessionId
      ? { ...item, sets: [...item.sets, createWorkoutSet(item.sets.length + 1)] }
      : item),
  }
}

export function isValidWeight(value) {
  if (value === '' || value === null || value === undefined) return false
  const weight = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(weight) && weight >= 0
}

export function isValidReps(value) {
  if (value === '' || value === null || value === undefined) return false
  const reps = typeof value === 'number' ? value : Number(value)
  return Number.isInteger(reps) && reps >= 1
}

export function canCompleteSet(set) {
  return isValidWeight(set?.weightKg) && isValidReps(set?.reps)
}

export function getWorkoutProgress(session) {
  const supported = (session?.exercises ?? []).filter((item) => isSupportedWorkoutExercise(item.exerciseId))
  const sets = supported.flatMap((item) => item.sets)
  const completedSets = sets.filter((set) => set.completed).length
  const totalSets = sets.length
  const completedExercises = supported.filter((item) => item.sets.length && item.sets.every((set) => set.completed)).length
  return {
    completedSets,
    totalSets,
    completedExercises,
    totalExercises: supported.length,
    percent: totalSets ? Math.round((completedSets / totalSets) * 100) : 0,
  }
}

export function getWorkoutVolume(session) {
  const volume = (session?.exercises ?? []).reduce((total, item) => {
    if (!isSupportedWorkoutExercise(item.exerciseId)) return total
    return total + item.sets.reduce((setTotal, set) => (
      set.completed && isValidWeight(set.weightKg) && isValidReps(set.reps)
        ? setTotal + set.weightKg * set.reps
        : setTotal
    ), 0)
  }, 0)
  return Math.round((volume + Number.EPSILON) * 100) / 100
}

export function finishWorkout(session, now = new Date(), storage = getStorage()) {
  if (!session || session.status !== 'active' || !storage) return { ok: false, error: 'storage' }
  try {
    const history = loadWorkoutHistory(storage)
    if (history.some((item) => item.id === session.id)) {
      const active = loadActiveWorkout(storage)
      if (active?.id === session.id) storage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
      return { ok: true, session: history.find((item) => item.id === session.id) }
    }

    const active = loadActiveWorkout(storage)
    if (!active || active.id !== session.id) return { ok: false, error: 'stale-session' }

    const finishedAt = now.toISOString()
    const completed = {
      ...session,
      status: 'completed',
      finishedAt,
      durationSeconds: Math.max(0, Math.floor((Date.parse(finishedAt) - Date.parse(session.startedAt)) / 1000)),
    }
    if (!validateCompletedWorkout(completed)) return { ok: false, error: 'invalid' }
    if (!saveWorkoutHistory([...history, completed], storage)) return { ok: false, error: 'storage' }
    storage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY)
    if (storage.getItem(ACTIVE_WORKOUT_STORAGE_KEY) !== null) return { ok: false, error: 'storage' }
    return { ok: true, session: completed }
  } catch {
    return { ok: false, error: 'storage' }
  }
}
