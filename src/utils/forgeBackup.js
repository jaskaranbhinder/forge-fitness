import { createEmptyWeeklyRoutine, ROUTINE_STORAGE_KEY, validateWeeklyRoutine } from './routine.js'
import { readBodyMeasurements, BODY_MEASUREMENTS_VERSION } from './bodyMeasurements.js'
import { readWorkoutTemplates, WORKOUT_TEMPLATES_VERSION } from './workoutTemplates.js'
import { DEFAULT_PROGRESSION_SETTINGS, PROGRESSION_SETTINGS_STORAGE_KEY, validateProgressionSettings } from './progression.js'
import { validateCompletedWorkout, WORKOUT_HISTORY_STORAGE_KEY, WORKOUT_VERSION } from './workouts.js'

function getStorage() {
  try { return globalThis.localStorage ?? null } catch { return null }
}

function parseRaw(storage, key) {
  try {
    const raw = storage.getItem(key)
    return raw === null ? { missing: true } : { value: JSON.parse(raw) }
  } catch { return { error: true } }
}

export function buildForgeBackup({ storage = getStorage(), now = new Date() } = {}) {
  if (!storage) return { ok: false, error: 'Browser storage is unavailable.' }
  const data = {}
  const warnings = []
  const routineRaw = parseRaw(storage, ROUTINE_STORAGE_KEY)
  if (routineRaw.missing) data.weeklyRoutine = createEmptyWeeklyRoutine()
  else if (!routineRaw.error && validateWeeklyRoutine(routineRaw.value).valid) data.weeklyRoutine = routineRaw.value
  else warnings.push('Weekly routine was omitted because its stored data is invalid or unreadable.')

  const historyRaw = parseRaw(storage, WORKOUT_HISTORY_STORAGE_KEY)
  if (historyRaw.missing) data.workoutHistory = { version: WORKOUT_VERSION, sessions: [] }
  else {
    const value = historyRaw.value
    if (!historyRaw.error && value?.version === WORKOUT_VERSION && Array.isArray(value.sessions)
      && value.sessions.every(validateCompletedWorkout) && new Set(value.sessions.map((session) => session.id)).size === value.sessions.length) data.workoutHistory = value
    else warnings.push('Workout history was omitted because its stored data is invalid or unreadable.')
  }

  const templates = readWorkoutTemplates(storage)
  if (templates.status === 'missing') data.workoutTemplates = { version: WORKOUT_TEMPLATES_VERSION, templates: [] }
  else if (templates.status === 'valid') data.workoutTemplates = { version: WORKOUT_TEMPLATES_VERSION, templates: templates.templates }
  else warnings.push('Workout templates were omitted because their stored data is invalid or partially unreadable.')

  const body = readBodyMeasurements(storage)
  if (body.status === 'missing') data.bodyMeasurements = { version: BODY_MEASUREMENTS_VERSION, entries: [] }
  else if (body.status === 'valid') data.bodyMeasurements = { version: BODY_MEASUREMENTS_VERSION, entries: body.entries }
  else warnings.push('Body measurements were omitted because their stored data is invalid or partially unreadable.')

  const progressionRaw = parseRaw(storage, PROGRESSION_SETTINGS_STORAGE_KEY)
  if (progressionRaw.missing) data.progressionSettings = { ...DEFAULT_PROGRESSION_SETTINGS }
  else if (!progressionRaw.error && validateProgressionSettings(progressionRaw.value)) data.progressionSettings = progressionRaw.value
  else warnings.push('Progression settings were omitted because their stored data is invalid or unreadable.')

  return { ok: true, backup: { application: 'FORGE', backupVersion: 1, exportedAt: now.toISOString(), data }, warnings }
}

export function downloadForgeBackup({ storage = getStorage(), now = new Date(), browser = globalThis } = {}) {
  const result = buildForgeBackup({ storage, now })
  if (!result.ok) return result
  try {
    const blob = new browser.Blob([JSON.stringify(result.backup, null, 2)], { type: 'application/json' })
    const url = browser.URL.createObjectURL(blob)
    const anchor = browser.document.createElement('a')
    anchor.href = url
    anchor.download = `forge-backup-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`
    browser.document.body.append(anchor)
    anchor.click()
    anchor.remove()
    browser.setTimeout(() => browser.URL.revokeObjectURL(url), 1000)
    return { ...result, downloaded: true }
  } catch { return { ok: false, error: 'The backup file could not be downloaded in this browser.' } }
}
