import assert from 'node:assert/strict'
import { getCalendarConsistency } from '../src/utils/workoutCalendar.js'
import { getWorkoutInsights } from '../src/utils/workoutInsights.js'
import { createWorkoutTemplate, deleteWorkoutTemplate, readWorkoutTemplates, startWorkoutFromTemplate, updateWorkoutTemplate, WORKOUT_TEMPLATES_STORAGE_KEY } from '../src/utils/workoutTemplates.js'
import { buildForgeBackup } from '../src/utils/forgeBackup.js'
import { respondToFitnessPrompt } from '../src/utils/fitnessAssistant.js'
import { createWorkoutSession, WORKOUT_HISTORY_STORAGE_KEY } from '../src/utils/workouts.js'

class MemoryStorage {
  values = new Map()
  getItem(key) { return this.values.get(key) ?? null }
  setItem(key, value) { this.values.set(key, String(value)) }
  removeItem(key) { this.values.delete(key) }
}

function completedSession(id, finishedAt, exerciseId, weightKg, reps) {
  const startedAt = new Date(Date.parse(finishedAt) - 1800_000)
  const session = createWorkoutSession({
    dayId: null,
    title: `Session ${id}`,
    isRestDay: false,
    exercises: [{ exerciseId, plannedSets: 1 }],
  }, startedAt)
  assert.ok(session)
  session.id = id
  const set = session.exercises[0].sets[0]
  set.weightKg = weightKg
  set.reps = reps
  set.completed = true
  set.completedAt = finishedAt
  return { ...session, status: 'completed', finishedAt, durationSeconds: 1800 }
}

const first = completedSession('session-a', '2026-12-21T12:00:00.000Z', 'barbell-bench-press', 40, 10)
const second = completedSession('session-b', '2026-12-28T12:00:00.000Z', 'barbell-bench-press', 42.5, 8)
const history = [second, first]
const historyBefore = JSON.stringify(history)
const reference = new Date('2026-12-30T12:00:00.000Z')

const calendar = getCalendarConsistency(history, reference)
assert.equal(calendar.completedWorkouts, 2)
assert.equal(calendar.activeDays, 2)
assert.equal(calendar.currentWeekWorkouts, 1)
assert.equal(calendar.currentStreak, 2)
assert.equal(calendar.longestStreak, 2)
assert.equal(getCalendarConsistency([], reference).longestStreak, 0)
assert.equal(JSON.stringify(history), historyBefore, 'calendar selectors must not mutate history')

const insights = getWorkoutInsights(history, reference)
assert.equal(insights.currentWeekWorkouts, 1)
assert.equal(insights.last30DayWorkouts, 2)
assert.equal(insights.currentWeekVolumeKg, 340)
assert.equal(insights.previousWeekVolumeKg, 400)
assert.equal(insights.volumeDifferencePercent, -15)
assert.equal(insights.exerciseFrequency[0].exerciseId, 'barbell-bench-press')
assert.equal(insights.exerciseFrequency[0].count, 2)
assert.equal(getWorkoutInsights([], reference).volumeDifferencePercent, null)

const storage = new MemoryStorage()
const templateInput = { name: 'Push Day', description: 'Pressing work', exercises: [{ exerciseId: 'barbell-bench-press', plannedSets: 3, plannedReps: 8 }] }
const created = createWorkoutTemplate(templateInput, { storage, now: reference, id: 'template-a' })
assert.equal(created.ok, true)
assert.equal(readWorkoutTemplates(storage).templates[0].id, 'template-a')
assert.equal(createWorkoutTemplate({ ...templateInput, name: '  ' }, { storage, now: reference, id: 'bad-template' }).ok, false)
const updated = updateWorkoutTemplate('template-a', { ...templateInput, name: 'Push A' }, { storage, now: new Date('2026-12-31T12:00:00.000Z') })
assert.equal(updated.ok, true)
assert.equal(updated.template.id, 'template-a')
assert.equal(updated.template.createdAt, created.template.createdAt)
assert.deepEqual(updated.template.exercises.map((item) => item.exerciseId), ['barbell-bench-press'])
const started = startWorkoutFromTemplate(updated.template, { storage, now: reference })
assert.equal(started.ok, true)
assert.equal(started.created, true)
assert.equal(started.session.exercises[0].plannedReps, 8)
assert.equal(started.session.exercises[0].sets.every((set) => set.weightKg === null && set.reps === null && !set.completed), true)
const resumed = startWorkoutFromTemplate(updated.template, { storage, now: reference })
assert.equal(resumed.created, false, 'a template must not replace an existing active workout')
assert.equal(resumed.session.id, started.session.id)
assert.equal(deleteWorkoutTemplate('template-a', { storage }).ok, true)
assert.deepEqual(readWorkoutTemplates(storage).templates, [])
assert.ok(storage.getItem('forge.activeWorkout.v1'), 'template deletion must not alter the active workout')

storage.setItem(WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify({ version: 1, sessions: history }))
const backup = buildForgeBackup({ storage, now: reference })
assert.equal(backup.ok, true)
assert.equal(backup.backup.application, 'FORGE')
assert.equal(backup.backup.backupVersion, 1)
assert.equal(backup.backup.data.workoutHistory.sessions.length, 2)
assert.equal(backup.backup.data.workoutTemplates.version, 1)
storage.setItem(WORKOUT_TEMPLATES_STORAGE_KEY, '{bad json')
const malformedBackup = buildForgeBackup({ storage, now: reference })
assert.equal(malformedBackup.ok, true)
assert.equal('workoutTemplates' in malformedBackup.backup.data, false, 'malformed template data must be omitted')
assert.ok(malformedBackup.warnings.length)
assert.equal(storage.getItem(WORKOUT_TEMPLATES_STORAGE_KEY), '{bad json', 'export must not rewrite malformed source data')

assert.match(respondToFitnessPrompt('show consistency', { history, now: reference }), /active-week streak is 2 weeks/)
assert.match(respondToFitnessPrompt('latest workout', { history, bodyEntries: [], now: reference }), /Session session-b/)
assert.match(respondToFitnessPrompt('latest body weight', { history: [], bodyEntries: [], now: reference }), /not recorded body weight yet/)
assert.match(respondToFitnessPrompt('help', { history: [], bodyEntries: [], now: reference }), /workout history/)
assert.equal(respondToFitnessPrompt('tell me a joke', { history: [], bodyEntries: [], now: reference }), respondToFitnessPrompt('help', { history: [], bodyEntries: [], now: reference }))
assert.equal(JSON.parse(storage.getItem(WORKOUT_HISTORY_STORAGE_KEY)).sessions.length, 2, 'template and export operations must not mutate workout history')

console.log('PASS workout calendar: empty state, Monday-week streaks, immutable history')
console.log('PASS workout insights: frequency, exercise counts, external volume and zero denominator')
console.log('PASS templates: validation, create/edit/delete, planned-reps snapshot and active-session conflict safety')
console.log('PASS export: versioned envelope, valid history, malformed-data omission without overwrite')
console.log('PASS local assistant: data-derived prompts, empty data and honest fallback')
