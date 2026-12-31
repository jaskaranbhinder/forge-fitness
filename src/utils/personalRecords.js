import { getExerciseById } from './exercises.js'
import { getLocalDateKey } from './dates.js'
import { isValidReps, isValidWeight, validateCompletedWorkout } from './workouts.js'

const EXTERNAL_EQUIPMENT = new Set(['barbell', 'dumbbell', 'cable', 'machine', 'smith_machine'])

function validTimestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function stableJson(value) {
  try { return JSON.stringify(value) } catch { return '' }
}

function compareSessions(left, right) {
  return Date.parse(left.finishedAt) - Date.parse(right.finishedAt)
    || left.id.localeCompare(right.id)
    || stableJson(left).localeCompare(stableJson(right))
}

export function normalizeExternalLoad(weightKg) {
  if (!isValidWeight(weightKg)) return null
  return Object.is(Number(weightKg), -0) ? '0' : Number(weightKg).toString()
}

export function getExerciseRecordCapabilities(exercise) {
  if (!exercise) return { available: false, reason: 'Exercise definition is unavailable.' }
  if (exercise.trackingType === 'weight_reps' && EXTERNAL_EQUIPMENT.has(exercise.equipment)) {
    return { available: true, externalLoad: true, fixedLoadReps: true, volume: true, bodyweight: false }
  }
  if (exercise.trackingType === 'weight_reps' && exercise.equipment === 'bodyweight') {
    return { available: true, externalLoad: true, fixedLoadReps: true, volume: true, bodyweight: true }
  }
  if (exercise.trackingType === 'reps_only' && exercise.equipment === 'bodyweight') {
    return { available: true, externalLoad: false, fixedLoadReps: true, volume: false, bodyweight: true }
  }
  return { available: false, reason: `Records are unavailable for ${exercise.trackingType.replaceAll('_', ' ')} tracking or ambiguous equipment.` }
}

function eligibleSet(set, exercise, capabilities) {
  if (!set || typeof set.id !== 'string' || !set.id || !Number.isInteger(set.setNumber) || set.setNumber < 1
    || set.completed !== true || !validTimestamp(set.completedAt) || !isValidWeight(set.weightKg) || !isValidReps(set.reps)) return null

  const weightKg = Number(set.weightKg)
  const loadKey = normalizeExternalLoad(weightKg)
  if (capabilities.bodyweight && exercise.trackingType === 'reps_only' && weightKg !== 0) return null
  return { id: set.id, setNumber: set.setNumber, weightKg, loadKey, reps: Number(set.reps), completedAt: set.completedAt }
}

function compareExerciseEntries(left, right) {
  return String(left.id).localeCompare(String(right.id)) || stableJson(left).localeCompare(stableJson(right))
}

export function getEligibleCompletedExerciseSessions(history) {
  const seenSessionIds = new Set()
  const sessions = (Array.isArray(history) ? history : [])
    .filter((session) => session && typeof session.id === 'string' && session.id
      && validTimestamp(session.finishedAt) && validateCompletedWorkout(session))
    .slice()
    .sort(compareSessions)
    .filter((session) => {
      if (seenSessionIds.has(session.id)) return false
      seenSessionIds.add(session.id)
      return true
    })

  return sessions.map((session) => {
    const seenExerciseIds = new Set()
    const entries = session.exercises.slice().sort(compareExerciseEntries).flatMap((item) => {
      if (!item || seenExerciseIds.has(item.exerciseId)) return []
      seenExerciseIds.add(item.exerciseId)
      const exercise = getExerciseById(item.exerciseId)
      const capabilities = getExerciseRecordCapabilities(exercise)
      if (!capabilities.available) return []
      const sets = item.sets.map((set) => eligibleSet(set, exercise, capabilities)).filter(Boolean)
      if (!sets.length) return []
      const volumeSets = capabilities.volume
        ? sets.filter((set) => !capabilities.bodyweight || set.weightKg > 0)
        : []
      const volumeKg = volumeSets.reduce((total, set) => total + set.weightKg * set.reps, 0)
      return [{
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        equipment: exercise.equipment,
        trackingType: exercise.trackingType,
        capabilities,
        exerciseEntryId: item.id,
        plannedSets: item.plannedSets,
        sets,
        volumeSets,
        volumeKg: Math.round((volumeKg + Number.EPSILON) * 100) / 100,
      }]
    })
    const dateKey = getLocalDateKey(new Date(session.finishedAt))
    return {
      sessionId: session.id,
      workoutTitle: session.title,
      finishedAt: session.finishedAt,
      localDate: dateKey,
      entries,
      externalVolumeKg: Math.round((entries.reduce((total, entry) => total + entry.volumeKg, 0) + Number.EPSILON) * 100) / 100,
    }
  })
}

function makeEvent({ session, entry, recordType, eventType, value, previousValue, set, loadKg, setIds }) {
  const suffix = recordType === 'reps_at_load' ? `:${normalizeExternalLoad(loadKg)}` : ''
  return {
    id: `record:${session.sessionId}:${entry.exerciseId}:${recordType}${suffix}`,
    exerciseId: entry.exerciseId,
    exerciseName: entry.exerciseName,
    recordType,
    eventType,
    sessionId: session.sessionId,
    workoutTitle: session.workoutTitle,
    exerciseEntryId: entry.exerciseEntryId,
    setId: set?.id ?? null,
    setIds: setIds ?? (set ? [set.id] : []),
    finishedAt: session.finishedAt,
    localDate: session.localDate,
    value,
    previousValue,
    difference: previousValue === null ? null : Math.round((value - previousValue + Number.EPSILON) * 100) / 100,
    loadKg: loadKg ?? null,
    repetitions: set?.reps ?? (recordType === 'reps_at_load' ? value : null),
  }
}

export function getPersonalRecordData(history) {
  const eligibleSessions = getEligibleCompletedExerciseSessions(history)
  const currentByExercise = new Map()
  const events = []

  for (const session of eligibleSessions) {
    for (const entry of session.entries) {
      let current = currentByExercise.get(entry.exerciseId)
      if (!current) {
        current = { exerciseId: entry.exerciseId, exerciseName: entry.exerciseName, heaviestExternalLoad: null, fixedLoadReps: new Map(), exerciseSessionVolume: null }
        currentByExercise.set(entry.exerciseId, current)
      }

      if (entry.capabilities.externalLoad) {
        const eligibleLoadSets = entry.sets.filter((set) => !entry.capabilities.bodyweight || set.weightKg > 0)
        if (eligibleLoadSets.length) {
          const maxWeight = Math.max(...eligibleLoadSets.map((set) => set.weightKg))
          const set = eligibleLoadSets.find((item) => item.weightKg === maxWeight)
          const previous = current.heaviestExternalLoad?.value ?? null
          if (previous === null || maxWeight > previous) {
            const event = makeEvent({ session, entry, recordType: 'heaviest_external_load', eventType: previous === null ? 'initial_record' : 'broken_record', value: maxWeight, previousValue: previous, set })
            events.push(event)
            current.heaviestExternalLoad = { ...event, establishedBySessionId: session.sessionId }
          }
        }
      }

      if (entry.capabilities.fixedLoadReps) {
        const byLoad = new Map()
        for (const set of entry.sets) {
          const existing = byLoad.get(set.loadKey)
          if (!existing || set.reps > existing.reps) byLoad.set(set.loadKey, set)
        }
        for (const set of byLoad.values()) {
          const previousRecord = current.fixedLoadReps.get(set.loadKey)
          const previous = previousRecord?.value ?? null
          if (previous === null || set.reps > previous) {
            const event = makeEvent({ session, entry, recordType: 'reps_at_load', eventType: previous === null ? 'initial_record' : 'broken_record', value: set.reps, previousValue: previous, set, loadKg: set.weightKg })
            events.push(event)
            current.fixedLoadReps.set(set.loadKey, { ...event, establishedBySessionId: session.sessionId })
          }
        }
      }

      if (entry.capabilities.volume && entry.volumeSets.length) {
        const previous = current.exerciseSessionVolume?.value ?? null
        if (previous === null || entry.volumeKg > previous) {
          const event = makeEvent({ session, entry, recordType: 'exercise_session_volume', eventType: previous === null ? 'initial_record' : 'broken_record', value: entry.volumeKg, previousValue: previous, setIds: entry.volumeSets.map((set) => set.id) })
          events.push(event)
          current.exerciseSessionVolume = { ...event, establishedBySessionId: session.sessionId }
        }
      }
    }
  }

  const records = [...currentByExercise.values()].map((record) => {
    const fixedLoadReps = [...record.fixedLoadReps.values()]
      .sort((left, right) => right.loadKg - left.loadKg || right.value - left.value || left.id.localeCompare(right.id))
    const topLoadKey = record.heaviestExternalLoad ? normalizeExternalLoad(record.heaviestExternalLoad.value) : '0'
    return {
      ...record,
      fixedLoadReps,
      fixedLoadRepsAtHeaviestLoad: fixedLoadReps.find((item) => normalizeExternalLoad(item.loadKg) === topLoadKey) ?? null,
      latestEventAt: events.filter((event) => event.exerciseId === record.exerciseId).at(-1)?.finishedAt ?? null,
    }
  })
  events.sort((left, right) => Date.parse(left.finishedAt) - Date.parse(right.finishedAt)
    || left.sessionId.localeCompare(right.sessionId)
    || left.exerciseId.localeCompare(right.exerciseId)
    || left.recordType.localeCompare(right.recordType)
    || String(left.loadKg ?? '').localeCompare(String(right.loadKg ?? '')))

  return { eligibleSessions, records, events, totalExternalVolumeKg: Math.round((eligibleSessions.reduce((total, session) => total + session.externalVolumeKg, 0) + Number.EPSILON) * 100) / 100 }
}

export function getPersonalRecordEventsForSession(recordData, sessionId) {
  return recordData.events.filter((event) => event.sessionId === sessionId)
}

export function getLatestBrokenRecordEvent(recordData) {
  return recordData.events.filter((event) => event.eventType === 'broken_record')
    .slice()
    .sort((left, right) => Date.parse(right.finishedAt) - Date.parse(left.finishedAt)
      || right.sessionId.localeCompare(left.sessionId)
      || left.id.localeCompare(right.id))[0] ?? null
}

export function getCurrentHeaviestLoad(record) {
  return record?.heaviestExternalLoad ?? null
}
