import { getExerciseById } from './exercises.js'

export const ACTIVE_WORKOUT_TARGETS_KEY = 'forge.activeWorkoutTargets.v1'
const TARGETS_VERSION = 1

function getStorage() {
  try { return globalThis.localStorage ?? null } catch { return null }
}

function isValidTarget(target) {
  return Boolean(target && typeof target === 'object'
    && getExerciseById(target.exerciseId)
    && (target.targetWeightKg === null || (Number.isFinite(target.targetWeightKg) && target.targetWeightKg >= 0 && target.targetWeightKg <= 2000))
    && Number.isInteger(target.targetMinReps) && target.targetMinReps >= 1
    && Number.isInteger(target.targetMaxReps) && target.targetMaxReps >= target.targetMinReps
    && target.targetMaxReps <= 100
    && Number.isInteger(target.targetSetCount) && target.targetSetCount >= 1 && target.targetSetCount <= 20
    && ['suggested', 'manual'].includes(target.source)
    && typeof target.acceptedAt === 'string' && Number.isFinite(Date.parse(target.acceptedAt))
    && target.recommendationRulesVersion === 1
    && Array.isArray(target.sourceSessionIds) && target.sourceSessionIds.every((id) => typeof id === 'string'))
}

function readStore(storage) {
  if (!storage) return { store: null, error: 'storage-unavailable' }
  try {
    const raw = storage.getItem(ACTIVE_WORKOUT_TARGETS_KEY)
    if (!raw) return { store: { version: TARGETS_VERSION, sessions: {} }, error: null }
    const store = JSON.parse(raw)
    if (!store || store.version !== TARGETS_VERSION || !store.sessions || typeof store.sessions !== 'object' || Array.isArray(store.sessions)) {
      return { store: null, error: 'invalid-storage' }
    }
    return { store, error: null }
  } catch {
    return { store: null, error: 'storage-read' }
  }
}

function writeStore(store, storage) {
  try {
    const serialized = JSON.stringify(store)
    storage.setItem(ACTIVE_WORKOUT_TARGETS_KEY, serialized)
    return storage.getItem(ACTIVE_WORKOUT_TARGETS_KEY) === serialized
  } catch {
    return false
  }
}

export function loadWorkoutTargetState(sessionId, storage = getStorage()) {
  const { store, error } = readStore(storage)
  if (error) return { targets: {}, error }
  const entries = store.sessions[sessionId]
  if (!entries || typeof entries !== 'object' || Array.isArray(entries)) return { targets: {}, error: null }
  const targets = Object.fromEntries(Object.entries(entries).filter(([, entry]) => (
    entry && typeof entry === 'object' && typeof entry.dismissed === 'boolean'
    && (entry.target === null || isValidTarget(entry.target))
  )))
  return { targets, error: null }
}

export function saveWorkoutTarget(sessionId, exerciseSessionId, target, storage = getStorage()) {
  if (typeof sessionId !== 'string' || !sessionId || typeof exerciseSessionId !== 'string' || !exerciseSessionId || !isValidTarget(target)) {
    return { ok: false, error: 'invalid-target' }
  }
  const { store, error } = readStore(storage)
  if (error) return { ok: false, error }
  const next = {
    version: TARGETS_VERSION,
    sessions: {
      ...store.sessions,
      [sessionId]: { ...(store.sessions[sessionId] ?? {}), [exerciseSessionId]: { target, dismissed: false } },
    },
  }
  return writeStore(next, storage) ? { ok: true } : { ok: false, error: 'storage-write' }
}

export function dismissWorkoutRecommendation(sessionId, exerciseSessionId, exerciseId, storage = getStorage()) {
  if (typeof sessionId !== 'string' || !sessionId || typeof exerciseSessionId !== 'string' || !exerciseSessionId || !getExerciseById(exerciseId)) {
    return { ok: false, error: 'invalid-target' }
  }
  const { store, error } = readStore(storage)
  if (error) return { ok: false, error }
  const previous = store.sessions[sessionId]?.[exerciseSessionId]
  const next = {
    version: TARGETS_VERSION,
    sessions: {
      ...store.sessions,
      [sessionId]: { ...(store.sessions[sessionId] ?? {}), [exerciseSessionId]: { target: previous?.target ?? null, dismissed: true, exerciseId } },
    },
  }
  return writeStore(next, storage) ? { ok: true } : { ok: false, error: 'storage-write' }
}

export function removeWorkoutTarget(sessionId, exerciseSessionId, storage = getStorage()) {
  const { store, error } = readStore(storage)
  if (error) return { ok: false, error }
  const current = store.sessions[sessionId]
  if (!current || !Object.hasOwn(current, exerciseSessionId)) return { ok: true }
  const entries = { ...current }
  delete entries[exerciseSessionId]
  const sessions = { ...store.sessions }
  if (Object.keys(entries).length) sessions[sessionId] = entries
  else delete sessions[sessionId]
  return writeStore({ version: TARGETS_VERSION, sessions }, storage) ? { ok: true } : { ok: false, error: 'storage-write' }
}

export function clearWorkoutTargets(sessionId, storage = getStorage()) {
  const { store, error } = readStore(storage)
  if (error) return { ok: false, error }
  const sessions = { ...store.sessions }
  delete sessions[sessionId]
  return writeStore({ version: TARGETS_VERSION, sessions }, storage) ? { ok: true } : { ok: false, error: 'storage-write' }
}

export { isValidTarget as validateWorkoutTarget }
