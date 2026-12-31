import assert from 'node:assert/strict'
import { exerciseDatabase } from '../src/data/exercises.js'
import { validateExerciseDatabase } from '../src/utils/exerciseValidation.js'
import {
  getEquipmentLabel,
  getExerciseById,
  getExercisesByEquipment,
  getExercisesByMuscle,
  getMuscleLabel,
  searchExercises,
} from '../src/utils/exercises.js'

const result = validateExerciseDatabase()
assert.equal(result.valid, true, result.errors.join('\n'))
assert.equal(getExerciseById('dumbbell-bench-press')?.name, 'Dumbbell Bench Press')
assert.equal(getExerciseById('not-a-real-exercise'), undefined)
assert.equal(searchExercises('').length, exerciseDatabase.length)
assert.ok(searchExercises('  BENCH  ').some((exercise) => exercise.id === 'barbell-bench-press'))
assert.ok(getExercisesByMuscle('chest').some((exercise) => exercise.id === 'push-up'))
assert.ok(getExercisesByEquipment('cable').every((exercise) => exercise.equipment === 'cable'))
assert.equal(getMuscleLabel('unknown-muscle'), null)
assert.equal(getEquipmentLabel('unknown-equipment'), null)

console.log(`Validated ${result.total} exercises.`)
for (const [muscleId, count] of Object.entries(result.countsByMuscle)) {
  console.log(`${muscleId}: ${count}`)
}
console.log('Search, lookup, filter, and image path checks passed.')
