import { getExerciseById } from './exercises.js'
import { routineDays } from '../data/routineDays.js'

export const ROUTINE_STORAGE_KEY = 'forge.weeklyRoutine.v1'
export const ROUTINE_VERSION = 1
export const MIN_PLANNED_SETS = 1
export const MAX_PLANNED_SETS = 20

const dayIds = routineDays.map(({ id }) => id)

export function createEmptyWeeklyRoutine() {
  return {
    version: ROUTINE_VERSION,
    days: routineDays.map(({ id }) => ({
      dayId: id,
      title: '',
      isRestDay: id === 'sunday',
      exercises: [],
    })),
  }
}

export function getRoutineDay(routine, dayId) {
  return routine?.days?.find((day) => day.dayId === dayId) ?? null
}

export function getRoutineDayForDate(date, routine) {
  const dateDay = date.getDay()
  const dayIndex = dateDay === 0 ? 6 : dateDay - 1
  const dayDefinition = routineDays[dayIndex]
  const day = getRoutineDay(routine, dayDefinition.id)

  return day ? { ...day, dayName: dayDefinition.name } : null
}

export function getTotalPlannedSets(day) {
  return (day?.exercises ?? []).reduce((total, item) => total + item.plannedSets, 0)
}

export function isValidPlannedSetCount(value) {
  return Number.isInteger(value) && value >= MIN_PLANNED_SETS && value <= MAX_PLANNED_SETS
}

export function validateWeeklyRoutine(value) {
  const errors = []
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { valid: false, errors: ['Routine must be an object.'] }
  }
  if (value.version !== ROUTINE_VERSION) errors.push('Routine version is unsupported.')
  if (!Array.isArray(value.days) || value.days.length !== routineDays.length) {
    errors.push('Routine must contain all seven days.')
    return { valid: false, errors }
  }

  const seenDays = new Set()
  value.days.forEach((day, index) => {
    const expectedDayId = dayIds[index]
    if (!day || typeof day !== 'object' || day.dayId !== expectedDayId) {
      errors.push(`Day ${index + 1} must be ${expectedDayId}.`)
      return
    }
    if (seenDays.has(day.dayId)) errors.push(`Duplicate day: ${day.dayId}.`)
    seenDays.add(day.dayId)
    if (typeof day.title !== 'string' || day.title.length > 60) {
      errors.push(`${day.dayId} title must be text up to 60 characters.`)
    }
    if (typeof day.isRestDay !== 'boolean') errors.push(`${day.dayId} rest-day state must be boolean.`)
    if (!Array.isArray(day.exercises)) {
      errors.push(`${day.dayId} exercises must be an array.`)
      return
    }

    const seenExercises = new Set()
    day.exercises.forEach((item) => {
      if (!item || typeof item !== 'object' || typeof item.exerciseId !== 'string') {
        errors.push(`${day.dayId} contains an invalid exercise entry.`)
        return
      }
      if (!getExerciseById(item.exerciseId)) errors.push(`${day.dayId} references unknown exercise ${item.exerciseId}.`)
      if (seenExercises.has(item.exerciseId)) errors.push(`${day.dayId} contains duplicate exercise ${item.exerciseId}.`)
      seenExercises.add(item.exerciseId)
      if (!isValidPlannedSetCount(item.plannedSets)) {
        errors.push(`${item.exerciseId} planned sets must be an integer from ${MIN_PLANNED_SETS} to ${MAX_PLANNED_SETS}.`)
      }
    })
    if (day.isRestDay && day.exercises.length) errors.push(`${day.dayId} cannot be a rest day with exercises.`)
  })

  return { valid: errors.length === 0, errors }
}

function getBrowserStorage() {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadWeeklyRoutine(storage = getBrowserStorage()) {
  if (!storage) return createEmptyWeeklyRoutine()
  try {
    const stored = storage.getItem(ROUTINE_STORAGE_KEY)
    if (!stored) return createEmptyWeeklyRoutine()
    const routine = JSON.parse(stored)
    return validateWeeklyRoutine(routine).valid ? routine : createEmptyWeeklyRoutine()
  } catch {
    return createEmptyWeeklyRoutine()
  }
}

export function saveWeeklyRoutine(routine, storage = getBrowserStorage()) {
  if (!storage || !validateWeeklyRoutine(routine).valid) return false
  try {
    storage.setItem(ROUTINE_STORAGE_KEY, JSON.stringify(routine))
    return true
  } catch {
    return false
  }
}

export function addExercisesToDay(day, exerciseIds) {
  if (!day || day.isRestDay || !Array.isArray(exerciseIds)) return day
  const knownIds = new Set(day.exercises.map(({ exerciseId }) => exerciseId))
  const additions = []

  for (const exerciseId of exerciseIds) {
    if (!getExerciseById(exerciseId) || knownIds.has(exerciseId)) continue
    knownIds.add(exerciseId)
    additions.push({ exerciseId, plannedSets: 3 })
  }

  return { ...day, exercises: [...day.exercises, ...additions] }
}

export function removeExerciseFromDay(day, exerciseId) {
  if (!day) return day
  return { ...day, exercises: day.exercises.filter((item) => item.exerciseId !== exerciseId) }
}

export function setPlannedSets(day, exerciseId, plannedSets) {
  if (!day || !isValidPlannedSetCount(plannedSets)) return day
  return {
    ...day,
    exercises: day.exercises.map((item) => (
      item.exerciseId === exerciseId ? { ...item, plannedSets } : item
    )),
  }
}

export function moveExerciseInDay(day, exerciseId, direction) {
  if (!day || ![-1, 1].includes(direction)) return day
  const currentIndex = day.exercises.findIndex((item) => item.exerciseId === exerciseId)
  const nextIndex = currentIndex + direction
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= day.exercises.length) return day
  const exercises = day.exercises.slice()
  ;[exercises[currentIndex], exercises[nextIndex]] = [exercises[nextIndex], exercises[currentIndex]]
  return { ...day, exercises }
}

export function setDayRestMode(day, isRestDay) {
  if (!day || typeof isRestDay !== 'boolean') return day
  return { ...day, isRestDay, exercises: isRestDay ? [] : day.exercises }
}
