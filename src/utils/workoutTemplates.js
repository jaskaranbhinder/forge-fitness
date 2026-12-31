import { getExerciseById } from './exercises.js'
import { startWorkoutSession } from './workouts.js'

export const WORKOUT_TEMPLATES_STORAGE_KEY = 'forge.workoutTemplates.v1'
export const WORKOUT_TEMPLATES_VERSION = 1

function getStorage() {
  try { return globalThis.localStorage ?? null } catch { return null }
}

function validTimestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export function validateWorkoutTemplate(template) {
  if (!template || typeof template !== 'object' || Array.isArray(template)) return { valid: false, error: 'Template must be an object.' }
  if (typeof template.id !== 'string' || !template.id.trim()) return { valid: false, error: 'Template ID is missing.' }
  if (typeof template.name !== 'string' || !template.name.trim() || template.name.trim().length > 60) return { valid: false, error: 'Enter a template name up to 60 characters.' }
  if (typeof template.description !== 'string' || template.description.length > 300) return { valid: false, error: 'Description must be 300 characters or fewer.' }
  if (!validTimestamp(template.createdAt) || !validTimestamp(template.updatedAt)) return { valid: false, error: 'Template timestamps are invalid.' }
  if (!Array.isArray(template.exercises) || !template.exercises.length) return { valid: false, error: 'Add at least one exercise.' }
  const seen = new Set()
  for (const item of template.exercises) {
    if (!item || !getExerciseById(item.exerciseId) || seen.has(item.exerciseId)) return { valid: false, error: 'Templates need valid, unique exercise IDs.' }
    if (!Number.isInteger(item.plannedSets) || item.plannedSets < 1 || item.plannedSets > 20) return { valid: false, error: 'Planned sets must be between 1 and 20.' }
    if (item.plannedReps !== null && item.plannedReps !== undefined && (!Number.isInteger(item.plannedReps) || item.plannedReps < 1 || item.plannedReps > 100)) return { valid: false, error: 'Planned repetitions must be between 1 and 100.' }
    seen.add(item.exerciseId)
  }
  return { valid: true }
}

export function readWorkoutTemplates(storage = getStorage()) {
  if (!storage) return { status: 'unavailable', templates: [], error: 'Browser storage is unavailable.' }
  let raw
  try { raw = storage.getItem(WORKOUT_TEMPLATES_STORAGE_KEY) } catch { return { status: 'unavailable', templates: [], error: 'Workout templates could not be read.' } }
  if (raw === null) return { status: 'missing', templates: [], error: null }
  try {
    const value = JSON.parse(raw)
    if (value?.version !== WORKOUT_TEMPLATES_VERSION || !Array.isArray(value.templates)) return { status: 'invalid', templates: [], error: 'Saved workout templates have an unsupported or invalid structure.' }
    const ids = new Set()
    const templates = []
    for (const template of value.templates) {
      if (!validateWorkoutTemplate(template).valid || ids.has(template.id)) continue
      ids.add(template.id)
      templates.push({ ...template, name: template.name.trim(), exercises: template.exercises.map((item) => ({ ...item, plannedReps: item.plannedReps ?? null })) })
    }
    return { status: templates.length === value.templates.length ? 'valid' : 'partial', templates, error: templates.length === value.templates.length ? null : 'Some invalid templates were excluded; stored data has not been rewritten.' }
  } catch { return { status: 'invalid-json', templates: [], error: 'Workout templates could not be parsed; stored data has been left untouched.' } }
}

function writeTemplates(templates, storage) {
  try {
    const serialized = JSON.stringify({ version: WORKOUT_TEMPLATES_VERSION, templates })
    storage.setItem(WORKOUT_TEMPLATES_STORAGE_KEY, serialized)
    return storage.getItem(WORKOUT_TEMPLATES_STORAGE_KEY) === serialized
  } catch { return false }
}

function writableTemplates(storage) {
  const result = readWorkoutTemplates(storage)
  return ['missing', 'valid'].includes(result.status) ? { templates: result.templates } : { error: result.error }
}

export function createWorkoutTemplate(input, { storage = getStorage(), now = new Date(), id = globalThis.crypto?.randomUUID?.() ?? `template-${Date.now()}-${Math.random().toString(36).slice(2)}` } = {}) {
  if (!storage) return { ok: false, error: 'Browser storage is unavailable.' }
  const prepared = writableTemplates(storage)
  if (prepared.error) return { ok: false, error: prepared.error }
  const template = { id, name: typeof input?.name === 'string' ? input.name.trim() : '', description: typeof input?.description === 'string' ? input.description.trim() : '', exercises: Array.isArray(input?.exercises) ? input.exercises.map((item) => ({ exerciseId: item.exerciseId, plannedSets: item.plannedSets, plannedReps: item.plannedReps ?? null })) : [], createdAt: now.toISOString(), updatedAt: now.toISOString() }
  const validation = validateWorkoutTemplate(template)
  if (!validation.valid) return { ok: false, error: validation.error }
  if (prepared.templates.some((item) => item.id === id)) return { ok: false, error: 'Template ID already exists.' }
  const templates = [...prepared.templates, template]
  return writeTemplates(templates, storage) ? { ok: true, template, templates } : { ok: false, error: 'Template could not be saved.' }
}

export function updateWorkoutTemplate(id, input, { storage = getStorage(), now = new Date() } = {}) {
  if (!storage) return { ok: false, error: 'Browser storage is unavailable.' }
  const prepared = writableTemplates(storage)
  if (prepared.error) return { ok: false, error: prepared.error }
  const previous = prepared.templates.find((template) => template.id === id)
  if (!previous) return { ok: false, error: 'Template could not be found.' }
  const template = { id: previous.id, name: typeof input?.name === 'string' ? input.name.trim() : '', description: typeof input?.description === 'string' ? input.description.trim() : '', exercises: Array.isArray(input?.exercises) ? input.exercises.map((item) => ({ exerciseId: item.exerciseId, plannedSets: item.plannedSets, plannedReps: item.plannedReps ?? null })) : [], createdAt: previous.createdAt, updatedAt: now.toISOString() }
  const validation = validateWorkoutTemplate(template)
  if (!validation.valid) return { ok: false, error: validation.error }
  const templates = prepared.templates.map((item) => item.id === id ? template : item)
  return writeTemplates(templates, storage) ? { ok: true, template, templates } : { ok: false, error: 'Template could not be updated.' }
}

export function deleteWorkoutTemplate(id, { storage = getStorage() } = {}) {
  if (!storage) return { ok: false, error: 'Browser storage is unavailable.' }
  const prepared = writableTemplates(storage)
  if (prepared.error) return { ok: false, error: prepared.error }
  if (!prepared.templates.some((template) => template.id === id)) return { ok: false, error: 'Template could not be found.' }
  const templates = prepared.templates.filter((template) => template.id !== id)
  return writeTemplates(templates, storage) ? { ok: true, templates } : { ok: false, error: 'Template could not be deleted.' }
}

export function startWorkoutFromTemplate(template, { now = new Date(), storage = getStorage() } = {}) {
  if (!validateWorkoutTemplate(template).valid) return { ok: false, error: 'invalid-template' }
  const day = { dayId: null, title: template.name, isRestDay: false, exercises: template.exercises.map((item) => ({ ...item })) }
  return startWorkoutSession(day, now, storage)
}
