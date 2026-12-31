import { getLocalDateKey } from './dates.js'

export const BODY_MEASUREMENTS_STORAGE_KEY = 'forge.bodyMeasurements.v1'
export const BODY_MEASUREMENTS_VERSION = 1

export const bodyMetricRegistry = [
  { key: 'weightKg', label: 'Body Weight', shortLabel: 'Weight', unit: 'kg', step: '0.1', precision: 1, min: 20, max: 350, group: 'Body weight' },
  { key: 'waist', label: 'Waist', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Torso' },
  { key: 'chest', label: 'Chest', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Torso' },
  { key: 'shoulders', label: 'Shoulders', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Torso' },
  { key: 'hips', label: 'Hips', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Torso' },
  { key: 'neck', label: 'Neck', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Torso' },
  { key: 'leftUpperArm', label: 'Left Upper Arm', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Upper limbs' },
  { key: 'rightUpperArm', label: 'Right Upper Arm', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Upper limbs' },
  { key: 'leftThigh', label: 'Left Thigh', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Lower limbs' },
  { key: 'rightThigh', label: 'Right Thigh', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Lower limbs' },
  { key: 'leftCalf', label: 'Left Calf', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Lower limbs' },
  { key: 'rightCalf', label: 'Right Calf', unit: 'cm', step: '0.1', precision: 1, min: 10, max: 250, group: 'Lower limbs' },
]

export const circumferenceMetrics = bodyMetricRegistry.filter((metric) => metric.key !== 'weightKg')
export const measurementKeys = circumferenceMetrics.map((metric) => metric.key)

function browserStorage() {
  try { return globalThis.localStorage ?? null } catch { return null }
}

function validTimestamp(value) {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    && Number.isFinite(Date.parse(value))
}

export function isCanonicalLocalDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

export function getTodayLocalDate(now = new Date()) {
  return getLocalDateKey(now)
}

export function validateMeasurementDate(value, today = getTodayLocalDate()) {
  if (!isCanonicalLocalDate(value)) return 'Enter a valid calendar date.'
  if (value > today) return 'The date cannot be in the future.'
  return null
}

function parseMetricValue(value, metric) {
  if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) return { value: null }
  if (typeof value !== 'number' && typeof value !== 'string') return { error: `${metric.label} must be a number.` }
  const normalized = typeof value === 'string' ? value.trim() : value
  if (typeof normalized === 'string' && !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return { error: `${metric.label} must be a valid decimal number.` }
  const number = Number(normalized)
  if (!Number.isFinite(number)) return { error: `${metric.label} must be a finite number.` }
  if (number < metric.min || number > metric.max) return { error: `${metric.label} must be between ${metric.min} and ${metric.max} ${metric.unit}.` }
  return { value: number }
}

function normalizeMetrics(input = {}) {
  const errors = {}
  const normalized = { weightKg: null, measurementsCm: Object.fromEntries(measurementKeys.map((key) => [key, null])) }
  for (const metric of bodyMetricRegistry) {
    const rawValue = metric.key === 'weightKg' ? input.weightKg : input.measurementsCm?.[metric.key]
    const result = parseMetricValue(rawValue, metric)
    if (result.error) errors[metric.key] = result.error
    else if (metric.key === 'weightKg') normalized.weightKg = result.value
    else normalized.measurementsCm[metric.key] = result.value
  }
  if (normalized.weightKg === null && !measurementKeys.some((key) => normalized.measurementsCm[key] !== null)) {
    errors.entry = 'Enter at least one body weight or circumference measurement.'
  }
  return { normalized, errors }
}

export function validateMeasurementInput(input, { today = getTodayLocalDate(), notesLimit = 500 } = {}) {
  const safeInput = input && typeof input === 'object' ? input : {}
  const errors = {}
  const dateError = validateMeasurementDate(safeInput.date, today)
  if (dateError) errors.date = dateError
  const { normalized, errors: metricErrors } = normalizeMetrics(safeInput)
  Object.assign(errors, metricErrors)
  const rawNotes = safeInput.notes ?? ''
  if (typeof rawNotes !== 'string') errors.notes = 'Notes must be plain text.'
  else if (rawNotes.trim().length > notesLimit) errors.notes = `Notes must be ${notesLimit} characters or fewer.`
  const notes = typeof rawNotes === 'string' ? rawNotes.trim() : ''
  return { valid: Object.keys(errors).length === 0, errors, normalized: { date: safeInput.date, ...normalized, notes } }
}

export function sortMeasurementEntries(entries) {
  return (Array.isArray(entries) ? entries : []).filter((entry) => entry && typeof entry.id === 'string'
    && isCanonicalLocalDate(entry.date) && validTimestamp(entry.createdAt)).slice().sort((left, right) =>
    left.date.localeCompare(right.date)
    || Date.parse(left.createdAt) - Date.parse(right.createdAt)
    || left.id.localeCompare(right.id))
}

function normalizeStoredEntry(entry, today) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return { error: 'Entry is not an object.' }
  if (typeof entry.id !== 'string' || !entry.id.trim()) return { error: 'Entry ID is missing.' }
  if (validateMeasurementDate(entry.date, today)) return { error: 'Entry date is invalid or in the future.' }
  if (!validTimestamp(entry.createdAt) || !validTimestamp(entry.updatedAt)) return { error: 'Entry timestamps are invalid.' }
  if (entry.measurementsCm !== undefined && (!entry.measurementsCm || typeof entry.measurementsCm !== 'object' || Array.isArray(entry.measurementsCm))) return { error: 'Entry measurements are invalid.' }
  const { normalized, errors } = normalizeMetrics({ weightKg: entry.weightKg, measurementsCm: entry.measurementsCm })
  if (Object.keys(errors).length) return { error: Object.values(errors)[0] }
  const notes = entry.notes === undefined ? '' : entry.notes
  if (typeof notes !== 'string' || notes.length > 500) return { error: 'Entry notes are invalid.' }
  return { entry: { id: entry.id, date: entry.date, weightKg: normalized.weightKg, measurementsCm: normalized.measurementsCm, notes: notes.trim(), createdAt: entry.createdAt, updatedAt: entry.updatedAt } }
}

export function normalizeBodyMeasurementsEnvelope(raw, { today = getTodayLocalDate() } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { status: 'invalid', entries: [], error: 'Stored body progress data is not a valid object.' }
  if (raw.version !== BODY_MEASUREMENTS_VERSION) return { status: 'unsupported-version', entries: [], error: 'This body progress data uses a version this app does not support. The stored data has been left untouched.' }
  if (!Array.isArray(raw.entries)) return { status: 'invalid', entries: [], error: 'Stored body progress data is missing its entries list.' }
  const entries = []
  const seen = new Set()
  let invalidCount = 0
  for (const candidate of raw.entries) {
    const result = normalizeStoredEntry(candidate, today)
    if (result.error || seen.has(result.entry?.id)) { invalidCount += 1; continue }
    seen.add(result.entry.id)
    entries.push(result.entry)
  }
  return { status: invalidCount ? 'partial' : 'valid', entries: sortMeasurementEntries(entries), invalidCount, error: invalidCount ? `${invalidCount} invalid or duplicate body progress ${invalidCount === 1 ? 'entry was' : 'entries were'} excluded. Stored data has not been rewritten.` : null }
}

export function readBodyMeasurements(storage = browserStorage()) {
  if (!storage) return { status: 'unavailable', entries: [], error: 'Browser storage is unavailable.' }
  let serialized
  try { serialized = storage.getItem(BODY_MEASUREMENTS_STORAGE_KEY) } catch {
    return { status: 'unavailable', entries: [], error: 'Body progress storage could not be read.' }
  }
  if (serialized === null) return { status: 'missing', entries: [], error: null }
  try { return normalizeBodyMeasurementsEnvelope(JSON.parse(serialized)) } catch {
    return { status: 'invalid-json', entries: [], error: 'Body progress data could not be read. It has been left untouched.' }
  }
}

function createId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
    if (globalThis.crypto?.getRandomValues) {
      const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16))
      return `body-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`
    }
  } catch { /* use local fallback */ }
  const random = Math.random().toString(36).slice(2)
  return `body-${Date.now().toString(36)}-${random}`
}

function prepareWritableEntries(storage) {
  const result = readBodyMeasurements(storage)
  if (!['missing', 'valid'].includes(result.status)) return { error: result.error ?? 'Body progress data cannot be changed until its storage issue is resolved.' }
  return { entries: result.entries }
}

function writeEntries(entries, storage) {
  try {
    const serialized = JSON.stringify({ version: BODY_MEASUREMENTS_VERSION, entries: sortMeasurementEntries(entries) })
    storage.setItem(BODY_MEASUREMENTS_STORAGE_KEY, serialized)
    return storage.getItem(BODY_MEASUREMENTS_STORAGE_KEY) === serialized
  } catch { return false }
}

export function createMeasurementEntry(input, { storage = browserStorage(), now = new Date(), id = createId() } = {}) {
  if (!storage) return { ok: false, reason: 'storage', error: 'Browser storage is unavailable. Your entry was not saved.' }
  if (typeof id !== 'string' || !id.trim()) return { ok: false, reason: 'invalid-id', error: 'A stable entry ID could not be created.' }
  const validation = validateMeasurementInput(input, { today: getTodayLocalDate(now) })
  if (!validation.valid) return { ok: false, reason: 'validation', errors: validation.errors }
  const prepared = prepareWritableEntries(storage)
  if (prepared.error) return { ok: false, reason: 'storage-data', error: prepared.error }
  if (prepared.entries.some((entry) => entry.id === id)) return { ok: false, reason: 'duplicate-id', error: 'A measurement with this ID already exists.' }
  const timestamp = now.toISOString()
  const entry = { id, ...validation.normalized, createdAt: timestamp, updatedAt: timestamp }
  const entries = [...prepared.entries, entry]
  if (!writeEntries(entries, storage)) return { ok: false, reason: 'storage', error: 'The entry could not be saved. Your values remain in the form.' }
  return { ok: true, entry, entries: sortMeasurementEntries(entries) }
}

export function updateMeasurementEntry(id, input, { storage = browserStorage(), now = new Date() } = {}) {
  if (!storage) return { ok: false, reason: 'storage', error: 'Browser storage is unavailable. Your entry was not saved.' }
  const validation = validateMeasurementInput(input, { today: getTodayLocalDate(now) })
  if (!validation.valid) return { ok: false, reason: 'validation', errors: validation.errors }
  const prepared = prepareWritableEntries(storage)
  if (prepared.error) return { ok: false, reason: 'storage-data', error: prepared.error }
  const existing = prepared.entries.find((entry) => entry.id === id)
  if (!existing) return { ok: false, reason: 'not-found', error: 'This measurement entry could not be found.' }
  const entry = { id: existing.id, ...validation.normalized, createdAt: existing.createdAt, updatedAt: now.toISOString() }
  const entries = prepared.entries.map((item) => item.id === id ? entry : item)
  if (!writeEntries(entries, storage)) return { ok: false, reason: 'storage', error: 'The entry could not be updated. Your values remain in the form.' }
  return { ok: true, entry, entries: sortMeasurementEntries(entries) }
}

export function deleteMeasurementEntry(id, { storage = browserStorage() } = {}) {
  if (!storage) return { ok: false, reason: 'storage', error: 'Browser storage is unavailable. The entry was not deleted.' }
  const prepared = prepareWritableEntries(storage)
  if (prepared.error) return { ok: false, reason: 'storage-data', error: prepared.error }
  if (!prepared.entries.some((entry) => entry.id === id)) return { ok: false, reason: 'not-found', error: 'This measurement entry could not be found.' }
  const entries = prepared.entries.filter((entry) => entry.id !== id)
  if (!writeEntries(entries, storage)) return { ok: false, reason: 'storage', error: 'The entry could not be deleted. Your data remains unchanged.' }
  return { ok: true, entries: sortMeasurementEntries(entries) }
}
