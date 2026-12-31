import { Check, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { equipmentCategories } from '../../data/equipment.js'
import { muscleCategories } from '../../data/exerciseCategories.js'
import { getEquipmentLabel, getMuscleLabel, searchExercises } from '../../utils/exercises.js'
import ExerciseImage from '../common/ExerciseImage.jsx'

function RoutineExerciseSelector({ existingExerciseIds, onCancel, onConfirm }) {
  const [query, setQuery] = useState('')
  const [muscleId, setMuscleId] = useState('all')
  const [equipmentId, setEquipmentId] = useState('all')
  const [selectedIds, setSelectedIds] = useState([])
  const existingIds = useMemo(() => new Set(existingExerciseIds), [existingExerciseIds])
  const results = searchExercises(query).filter((exercise) => (
    (muscleId === 'all' || exercise.primaryMuscle === muscleId)
    && (equipmentId === 'all' || exercise.equipment === equipmentId)
  ))

  function toggleExercise(exerciseId) {
    if (existingIds.has(exerciseId)) return
    setSelectedIds((current) => (
      current.includes(exerciseId)
        ? current.filter((id) => id !== exerciseId)
        : [...current, exerciseId]
    ))
  }

  return (
    <section className="routine-selector" aria-labelledby="routine-selector-heading">
      <div className="routine-selector__header">
        <div>
          <p className="page__eyebrow">EXERCISES</p>
          <h2 id="routine-selector-heading">Choose movements</h2>
          <p className="routine-selector__description">Select several exercises, then add them to this day.</p>
        </div>
        <button className="routine-icon-button" type="button" onClick={onCancel} aria-label="Close exercise selection">
          <X aria-hidden="true" />
        </button>
      </div>

      <div className="routine-selector__filters">
        <label className="routine-search">
          <span className="routine-sr-only">Search exercises</span>
          <Search className="routine-search__icon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search exercises"
          />
          {query && (
            <button className="routine-search__clear" type="button" onClick={() => setQuery('')} aria-label="Clear exercise search">
              <X aria-hidden="true" />
            </button>
          )}
        </label>
        <label className="routine-select">
          <span>Muscle</span>
          <select value={muscleId} onChange={(event) => setMuscleId(event.target.value)}>
            <option value="all">All muscles</option>
            {muscleCategories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label className="routine-select">
          <span>Equipment</span>
          <select value={equipmentId} onChange={(event) => setEquipmentId(event.target.value)}>
            <option value="all">All equipment</option>
            {equipmentCategories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
      </div>

      <p className="routine-selector__count" aria-live="polite">
        {results.length} {results.length === 1 ? 'exercise' : 'exercises'}
        <span aria-hidden="true"> · </span>
        {selectedIds.length} selected
      </p>

      {results.length ? (
        <ul className="routine-selector__list">
          {results.map((exercise) => {
            const isExisting = existingIds.has(exercise.id)
            const isSelected = selectedIds.includes(exercise.id)
            return (
              <li key={exercise.id}>
                <button
                  className={`routine-selector__item${isSelected ? ' is-selected' : ''}`}
                  type="button"
                  disabled={isExisting}
                  aria-pressed={isSelected || isExisting}
                  onClick={() => toggleExercise(exercise.id)}
                >
                  <ExerciseImage className="routine-selector__image" exercise={exercise} />
                  <span className="routine-selector__item-copy">
                    <span className="routine-selector__item-name">{exercise.name}</span>
                    <span className="routine-selector__item-meta">
                      {getMuscleLabel(exercise.primaryMuscle)} · {getEquipmentLabel(exercise.equipment)}
                    </span>
                  </span>
                  <span className="routine-selector__item-state">
                    {isExisting ? 'Added' : isSelected ? <><Check aria-hidden="true" /> Selected</> : 'Select'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="routine-selector__empty">
          <h3>No exercises found.</h3>
          <p>Try another name or change the filters.</p>
        </div>
      )}

      <div className="routine-selector__actions">
        <button className="routine-button routine-button--quiet" type="button" onClick={onCancel}>Cancel</button>
        <button
          className="routine-button routine-button--primary"
          type="button"
          disabled={!selectedIds.length}
          onClick={() => onConfirm(selectedIds)}
        >
          Add {selectedIds.length ? `${selectedIds.length} ` : ''}{selectedIds.length === 1 ? 'exercise' : 'exercises'}
        </button>
      </div>
    </section>
  )
}

export default RoutineExerciseSelector
