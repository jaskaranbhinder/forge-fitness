import { equipmentCategories } from '../data/equipment.js'
import { exerciseDatabase } from '../data/exercises.js'
import { muscleCategories } from '../data/exerciseCategories.js'
import { exerciseTypes } from '../data/exerciseTypes.js'
import { trackingTypes } from '../data/trackingTypes.js'

const exerciseTypeIds = new Set(exerciseTypes.map(({ id }) => id))
const requiredFields = [
  'id',
  'name',
  'primaryMuscle',
  'secondaryMuscles',
  'equipment',
  'type',
  'trackingType',
  'image',
]

export function validateExerciseDatabase(exercises = exerciseDatabase) {
  const errors = []
  const exerciseIds = new Set()
  const imagePaths = new Set()
  const muscleIds = new Set(muscleCategories.map(({ id }) => id))
  const equipmentIds = new Set(equipmentCategories.map(({ id }) => id))
  const trackingTypeIds = new Set(trackingTypes.map(({ id }) => id))
  const countsByMuscle = Object.fromEntries(
    muscleCategories.map(({ id }) => [id, 0]),
  )

  for (const exercise of exercises) {
    for (const field of requiredFields) {
      if (exercise[field] == null || exercise[field] === '') {
        errors.push(`${exercise.id ?? '(unknown exercise)'} is missing ${field}`)
      }
    }

    if (typeof exercise.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(exercise.id)) {
      errors.push(`Invalid exercise id: ${exercise.id}`)
    }
    if (exerciseIds.has(exercise.id)) errors.push(`Duplicate exercise id: ${exercise.id}`)
    exerciseIds.add(exercise.id)

    if (!muscleIds.has(exercise.primaryMuscle)) {
      errors.push(`${exercise.id} has unknown primary muscle: ${exercise.primaryMuscle}`)
    } else {
      countsByMuscle[exercise.primaryMuscle] += 1
    }

    if (!Array.isArray(exercise.secondaryMuscles)) {
      errors.push(`${exercise.id} secondaryMuscles must be an array`)
    } else {
      for (const muscleId of exercise.secondaryMuscles) {
        if (!muscleIds.has(muscleId)) errors.push(`${exercise.id} has unknown secondary muscle: ${muscleId}`)
      }
    }

    if (!equipmentIds.has(exercise.equipment)) {
      errors.push(`${exercise.id} has unknown equipment: ${exercise.equipment}`)
    }
    if (!exerciseTypeIds.has(exercise.type)) errors.push(`${exercise.id} has invalid type: ${exercise.type}`)
    if (!trackingTypeIds.has(exercise.trackingType)) {
      errors.push(`${exercise.id} has invalid tracking type: ${exercise.trackingType}`)
    }

    const expectedImagePath = `/images/exercises/${exercise.id}.webp`
    if (exercise.image !== expectedImagePath) {
      errors.push(`${exercise.id} image must be ${expectedImagePath}`)
    }
    if (imagePaths.has(exercise.image)) errors.push(`Duplicate image path: ${exercise.image}`)
    imagePaths.add(exercise.image)
  }

  return {
    valid: errors.length === 0,
    errors,
    total: exercises.length,
    countsByMuscle,
  }
}
