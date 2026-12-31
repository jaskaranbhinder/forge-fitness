import { equipmentCategories } from '../data/equipment.js'
import { exerciseDatabase } from '../data/exercises.js'
import { muscleCategories } from '../data/exerciseCategories.js'
import { exerciseTypes } from '../data/exerciseTypes.js'
import { trackingTypes } from '../data/trackingTypes.js'

export function getExerciseById(id) {
  return exerciseDatabase.find((exercise) => exercise.id === id)
}

export function getExercisesByMuscle(muscleId) {
  return exerciseDatabase.filter((exercise) => (
    exercise.primaryMuscle === muscleId || exercise.secondaryMuscles.includes(muscleId)
  ))
}

export function getExercisesByEquipment(equipmentId) {
  return exerciseDatabase.filter((exercise) => exercise.equipment === equipmentId)
}

export function searchExercises(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase()

  if (!normalizedQuery) return exerciseDatabase.slice()

  return exerciseDatabase.filter((exercise) => (
    exercise.name.toLocaleLowerCase().includes(normalizedQuery)
  ))
}

export function getMuscleLabel(id) {
  return muscleCategories.find((category) => category.id === id)?.name ?? null
}

export function getEquipmentLabel(id) {
  return equipmentCategories.find((item) => item.id === id)?.name ?? null
}

export function getExerciseTypeLabel(id) {
  return exerciseTypes.find((item) => item.id === id)?.name ?? null
}

export function getTrackingTypeLabel(id) {
  return trackingTypes.find((item) => item.id === id)?.name ?? null
}
