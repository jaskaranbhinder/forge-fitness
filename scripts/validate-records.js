import assert from 'node:assert/strict'
import { achievementDefinitions, getAchievementResults } from '../src/utils/achievements.js'
import {
  getExerciseRecordCapabilities,
  getLatestBrokenRecordEvent,
  getPersonalRecordData,
  getPersonalRecordEventsForSession,
  normalizeExternalLoad,
} from '../src/utils/personalRecords.js'
import { getExerciseById } from '../src/utils/exercises.js'
import { getWorkoutVolume } from '../src/utils/workouts.js'

let id = 0
function localIso(year, month, day, hour = 12) {
  return new Date(year, month - 1, day, hour).toISOString()
}

function workout(sessionId, date, items, extra = {}) {
  const finishedAt = typeof date === 'string' ? date : localIso(date.year, date.month, date.day, date.hour ?? 12)
  const startedAt = new Date(Date.parse(finishedAt) - 3600000).toISOString()
  const exercises = items.map(({ exerciseId, values, plannedSets = values.length, sets: specifiedSets, entryId }) => ({
    id: entryId ?? `entry-${sessionId}-${exerciseId}`,
    exerciseId,
    plannedSets,
    sets: specifiedSets ?? values.map(([weightKg, reps, completed = true], index) => {
      id += 1
      return {
        id: `set-${sessionId}-${id}`,
        setNumber: index + 1,
        weightKg,
        reps,
        completed,
        completedAt: completed ? finishedAt : null,
      }
    }),
  }))
  return { version: 1, id: sessionId, routineDayId: null, title: `Workout ${sessionId}`, status: 'completed', startedAt, finishedAt, durationSeconds: 3600, exercises, ...extra }
}

function oneExercise(sessionId, date, exerciseId, values, options = {}) {
  return workout(sessionId, date, [{ exerciseId, values, ...options }])
}

const first = oneExercise('session-a', { year: 2026, month: 1, day: 5 }, 'barbell-bench-press', [[40, 8], [40, 10], [45, 6]])
const second = oneExercise('session-b', { year: 2026, month: 1, day: 6 }, 'barbell-bench-press', [[45, 12], [45, 12], [45, 12]])
const third = oneExercise('session-c', { year: 2026, month: 1, day: 7 }, 'barbell-bench-press', [[47.5, 6], [47.5, 6]])
const fourth = oneExercise('session-d', { year: 2026, month: 1, day: 8 }, 'barbell-bench-press', [[47.5, 6], [47.5, 6]])
const otherExercise = oneExercise('session-e', { year: 2026, month: 1, day: 9 }, 'dumbbell-bench-press', [[20, 12]])
const outOfOrder = [fourth, otherExercise, third, second, first]
const snapshot = JSON.stringify(outOfOrder)

assert.equal(normalizeExternalLoad(40), '40')
assert.equal(normalizeExternalLoad(40.1), '40.1')
assert.notEqual(normalizeExternalLoad(40), normalizeExternalLoad(40.0000001))
assert.equal(getPersonalRecordData([]).records.length, 0)
assert.equal(getPersonalRecordData([]).events.length, 0)
assert.equal(getExerciseRecordCapabilities(getExerciseById('barbell-bench-press')).externalLoad, true)
assert.equal(getExerciseRecordCapabilities(getExerciseById('push-up')).externalLoad, false)
assert.equal(getExerciseRecordCapabilities(getExerciseById('plank')).available, false)
assert.equal(getExerciseRecordCapabilities(null).available, false)

const data = getPersonalRecordData(outOfOrder)
assert.equal(data.eligibleSessions.length, 5)
assert.equal(data.records.length, 2)
const bench = data.records.find((record) => record.exerciseId === 'barbell-bench-press')
const dumbbell = data.records.find((record) => record.exerciseId === 'dumbbell-bench-press')
assert.equal(bench.heaviestExternalLoad.value, 47.5)
assert.equal(bench.heaviestExternalLoad.repetitions, 6)
assert.equal(bench.heaviestExternalLoad.sessionId, 'session-c')
assert.equal(bench.fixedLoadReps.find((record) => record.loadKg === 40).value, 10)
assert.equal(bench.fixedLoadReps.find((record) => record.loadKg === 45).value, 12)
assert.equal(bench.fixedLoadRepsAtHeaviestLoad.value, 6)
assert.equal(bench.exerciseSessionVolume.value, 1620)
assert.equal(bench.exerciseSessionVolume.sessionId, 'session-b')
assert.equal(dumbbell.heaviestExternalLoad.value, 20)
assert.equal(JSON.stringify(outOfOrder), snapshot)

const eventsA = getPersonalRecordEventsForSession(data, 'session-a')
assert.equal(eventsA.filter((event) => event.eventType === 'initial_record').length, 4)
assert.equal(eventsA.some((event) => event.eventType === 'broken_record'), false)
const eventsB = getPersonalRecordEventsForSession(data, 'session-b')
assert.ok(eventsB.some((event) => event.recordType === 'reps_at_load' && event.loadKg === 45 && event.difference === 6))
assert.ok(eventsB.some((event) => event.recordType === 'exercise_session_volume' && event.difference === 630))
assert.equal(eventsB.some((event) => event.recordType === 'heaviest_external_load'), false)
assert.equal(getLatestBrokenRecordEvent(data).sessionId, 'session-c')
assert.equal(data.events.every((event, index, list) => !index || Date.parse(list[index - 1].finishedAt) <= Date.parse(event.finishedAt)), true)
assert.equal(new Set(data.events.map((event) => event.id)).size, data.events.length)

const tie = oneExercise('session-tie', { year: 2026, month: 1, day: 10 }, 'barbell-bench-press', [[47.5, 6], [47.5, 6]])
const tiedData = getPersonalRecordData([...outOfOrder, tie])
assert.equal(tiedData.events.filter((event) => event.sessionId === 'session-tie').length, 0)
assert.equal(tiedData.records.find((record) => record.exerciseId === 'barbell-bench-press').heaviestExternalLoad.sessionId, 'session-c')

const decimalRecords = getPersonalRecordData([
  oneExercise('decimal-a', { year: 2026, month: 2, day: 1 }, 'barbell-bench-press', [[40, 8]]),
  oneExercise('decimal-b', { year: 2026, month: 2, day: 2 }, 'barbell-bench-press', [[40.1, 8]]),
])
assert.equal(decimalRecords.records.find((record) => record.exerciseId === 'barbell-bench-press').fixedLoadReps.length, 2)

const bodyweightHistory = [
  oneExercise('bw-a', { year: 2026, month: 2, day: 3 }, 'push-up', [[0, 8], [0, 10]]),
  oneExercise('bw-b', { year: 2026, month: 2, day: 4 }, 'push-up', [[0, 12]]),
]
const bodyweightData = getPersonalRecordData(bodyweightHistory)
const bodyweightRecord = bodyweightData.records.find((record) => record.exerciseId === 'push-up')
assert.equal(bodyweightRecord.heaviestExternalLoad, null)
assert.equal(bodyweightRecord.fixedLoadRepsAtHeaviestLoad.value, 12)
assert.equal(bodyweightRecord.exerciseSessionVolume, null)
assert.equal(bodyweightData.totalExternalVolumeKg, 0)

const weightedBodyweight = getPersonalRecordData([
  oneExercise('weighted-bw', { year: 2026, month: 2, day: 5 }, 'dumbbell-pullover', [[15, 8]]),
])
assert.equal(weightedBodyweight.records.find((record) => record.exerciseId === 'dumbbell-pullover').heaviestExternalLoad.value, 15)
const unsupported = oneExercise('unsupported', { year: 2026, month: 2, day: 6 }, 'plank', [], { plannedSets: 1, sets: [{ id: 'unsupported-set', setNumber: 1, weightKg: null, reps: null, completed: false, completedAt: null }] })
assert.equal(getPersonalRecordData([unsupported]).records.length, 0)
const incomplete = oneExercise('incomplete', { year: 2026, month: 2, day: 7 }, 'barbell-bench-press', [[40, 12, false]])
assert.equal(getPersonalRecordData([incomplete]).records.length, 0)
const active = { ...first, id: 'active', status: 'active' }
delete active.finishedAt
assert.equal(getPersonalRecordData([active]).eligibleSessions.length, 0)
const corrupt = { ...first, finishedAt: 'not-a-date' }
assert.equal(getPersonalRecordData([corrupt]).eligibleSessions.length, 0)
const unknown = oneExercise('unknown', { year: 2026, month: 2, day: 8 }, 'not-in-database', [[10, 8]])
assert.equal(getPersonalRecordData([unknown]).eligibleSessions.length, 0)
const duplicateId = oneExercise('session-a', { year: 2026, month: 1, day: 5 }, 'barbell-bench-press', [[100, 12]])
assert.equal(getPersonalRecordData([first, duplicateId]).eligibleSessions.length, 1)
const identicalTime = [
  oneExercise('z-session', { year: 2026, month: 2, day: 9, hour: 12 }, 'barbell-bench-press', [[30, 10]]),
  oneExercise('a-session', { year: 2026, month: 2, day: 9, hour: 12 }, 'barbell-bench-press', [[35, 10]]),
]
assert.equal(getPersonalRecordData(identicalTime).records.find((record) => record.exerciseId === 'barbell-bench-press').heaviestExternalLoad.sessionId, 'a-session')
assert.equal(JSON.stringify(getPersonalRecordData(identicalTime)), JSON.stringify(getPersonalRecordData(identicalTime.slice().reverse())))

const getAchievement = (sessions, id) => getAchievementResults(sessions).achievements.find((achievement) => achievement.id === id)
const workoutMilestones = Array.from({ length: 50 }, (_, index) => oneExercise(`workout-${index + 1}`, { year: 2026, month: 3, day: 1 + index }, 'barbell-bench-press', [[20 + index, 10]]))
assert.equal(achievementDefinitions.length, 12)
assert.equal(getAchievement([], 'first_workout').progress, 0)
assert.equal(getAchievement(workoutMilestones.slice(0, 1), 'first_workout').unlocked, true)
assert.equal(getAchievement(workoutMilestones.slice(0, 5), 'five_workouts').unlocked, true)
assert.equal(getAchievement(workoutMilestones.slice(0, 10), 'ten_workouts').unlocked, true)
assert.equal(getAchievement(workoutMilestones.slice(0, 25), 'twenty_five_workouts').unlocked, true)
assert.equal(getAchievement(workoutMilestones, 'fifty_workouts').unlocked, true)
assert.equal(getAchievement(workoutMilestones, 'fifty_workouts').unlockedAt, workoutMilestones[49].finishedAt)

const daysThree = [1, 3, 5].map((day, index) => oneExercise(`three-${index}`, { year: 2026, month: 4, day }, 'barbell-bench-press', [[40, 8]]))
const threeDayResult = getAchievement(daysThree, 'three_training_days_week')
assert.equal(threeDayResult.unlocked, true)
assert.equal(threeDayResult.supportingSessionId, 'three-2')
const sameDayTwice = [
  oneExercise('same-day-a', { year: 2026, month: 4, day: 1, hour: 9 }, 'barbell-bench-press', [[40, 8]]),
  oneExercise('same-day-b', { year: 2026, month: 4, day: 1, hour: 18 }, 'barbell-bench-press', [[41, 8]]),
]
assert.equal(getAchievement(sameDayTwice, 'three_training_days_week').progress, 1)
const fourDays = [4, 5, 6, 7].map((day) => oneExercise(`four-${day}`, { year: 2026, month: 5, day }, 'barbell-bench-press', [[40 + day, 8]]))
assert.equal(getAchievement(fourDays, 'four_training_days_week').unlocked, true)

function dateAfter(date, dayOffset) {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day + dayOffset, 12)
  return { year: value.getFullYear(), month: value.getMonth() + 1, day: value.getDate() }
}
const consecutiveWeeks = Array.from({ length: 4 }, (_, index) => {
  const date = dateAfter('2026-06-01', index * 7)
  return oneExercise(`week-${index}`, date, 'barbell-bench-press', [[40 + index, 8]])
})
assert.equal(getAchievement(consecutiveWeeks, 'four_active_weeks').unlocked, true)
const brokenWeeks = [...consecutiveWeeks.slice(0, 2), oneExercise('week-after-gap', dateAfter('2026-06-01', 28), 'barbell-bench-press', [[50, 8]])]
assert.equal(getAchievement(brokenWeeks, 'four_active_weeks').unlocked, false)
const sundayMonday = [
  oneExercise('sunday', { year: 2026, month: 6, day: 7 }, 'barbell-bench-press', [[40, 8]]),
  oneExercise('monday', { year: 2026, month: 6, day: 8 }, 'barbell-bench-press', [[41, 8]]),
]
assert.equal(getAchievement(sundayMonday, 'three_training_days_week').progress, 1)

const baselineOnly = [oneExercise('baseline-only', { year: 2026, month: 7, day: 1 }, 'barbell-bench-press', [[40, 10]])]
assert.equal(getAchievement(baselineOnly, 'first_broken_record').unlocked, false)
const increasing = Array.from({ length: 6 }, (_, index) => oneExercise(`breaker-${index}`, { year: 2026, month: 7, day: index + 1 }, 'barbell-bench-press', [[40 + index * 2.5, 10]]))
assert.equal(getAchievement(increasing, 'first_broken_record').unlocked, true)
assert.equal(getAchievement(increasing, 'five_broken_record_workouts').unlocked, true)
const manyRecordTypesOneSession = [oneExercise('one-breaker-many', { year: 2026, month: 7, day: 2 }, 'barbell-bench-press', [[40, 12], [40, 12]])]
assert.equal(getAchievement(manyRecordTypesOneSession, 'five_broken_record_workouts').progress, 0)

const volumeSession = oneExercise('volume-10k', { year: 2026, month: 8, day: 1 }, 'barbell-bench-press', Array.from({ length: 10 }, () => [100, 10]))
assert.equal(getAchievement([volumeSession], 'ten_thousand_kg_volume').unlocked, true)
assert.equal(getAchievement([volumeSession], 'fifty_thousand_kg_volume').unlocked, false)
const volumeFiveSessions = Array.from({ length: 5 }, (_, index) => oneExercise(`volume-${index}`, { year: 2026, month: 8, day: index + 1 }, 'barbell-bench-press', Array.from({ length: 10 }, () => [100, 10])))
assert.equal(getAchievement(volumeFiveSessions, 'fifty_thousand_kg_volume').unlocked, true)
assert.equal(getAchievement(bodyweightHistory, 'ten_thousand_kg_volume').progress, 0)

const deletionSource = [first, second, third]
assert.equal(getPersonalRecordData(deletionSource).records.find((record) => record.exerciseId === 'barbell-bench-press').heaviestExternalLoad.value, 47.5)
assert.equal(getPersonalRecordData(deletionSource.filter((session) => session.id !== 'session-c')).records.find((record) => record.exerciseId === 'barbell-bench-press').heaviestExternalLoad.value, 45)
assert.equal(getAchievement(increasing, 'five_broken_record_workouts').unlocked, true)
assert.equal(getAchievement(increasing.filter((session) => session.id !== 'breaker-4'), 'five_broken_record_workouts').unlocked, false)
assert.equal(getPersonalRecordData(increasing.filter((session) => session.id !== 'breaker-4')).events.some((event) => event.sessionId === 'breaker-4'), false)
assert.equal(getWorkoutVolume(first), 990)

console.log('Records validation passed: eligible completed data, load and fixed-rep records, exercise volume, initial/broken/tied events, decimal normalization, bodyweight and unsupported handling, stable chronology, all achievement milestones, local weekly consistency, deletion recalculation, and immutable history-derived results.')
