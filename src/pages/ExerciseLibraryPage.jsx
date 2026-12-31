import { useLocation, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, Check, ChevronDown, Search, X } from 'lucide-react'
import ExerciseCard from '../components/exercises/ExerciseCard.jsx'
import { equipmentCategories } from '../data/equipment.js'
import { muscleCategories } from '../data/exerciseCategories.js'
import { getExercisesByMuscle, searchExercises } from '../utils/exercises.js'
import '../styles/exercises.css'

const muscleFilterOptions = [
  { id: 'all', name: 'All' },
  ...muscleCategories,
]

function ExerciseLibraryPage() {
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const requestedMuscle = searchParams.get('muscle') ?? 'all'
  const requestedEquipment = searchParams.get('equipment') ?? 'all'
  const selectedMuscle = muscleFilterOptions.some(({ id }) => id === requestedMuscle)
    ? requestedMuscle
    : 'all'
  const selectedEquipment = equipmentCategories.some(({ id }) => id === requestedEquipment)
    ? requestedEquipment
    : 'all'

  function updateSearchParam(key, value) {
    const nextParams = new URLSearchParams(searchParams)
    if (value === 'all' || value === '') nextParams.delete(key)
    else nextParams.set(key, value)
    setSearchParams(nextParams, { replace: true })
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  const muscleMatches = selectedMuscle === 'all'
    ? null
    : new Set(getExercisesByMuscle(selectedMuscle).map((exercise) => exercise.id))
  const exercises = searchExercises(query).filter((exercise) => (
    (muscleMatches === null || muscleMatches.has(exercise.id))
      && (selectedEquipment === 'all' || exercise.equipment === selectedEquipment)
  ))

  return (
    <div className="exercise-library">
      <Link className="exercise-back-link" to="/workout">
        <ArrowLeft aria-hidden="true" />
        <span>Workout</span>
      </Link>
      <header className="exercise-page-header">
        <p className="page__eyebrow">LIBRARY</p>
        <h1>Exercises.</h1>
        <p className="page__description">Find your next movement.</p>
      </header>

      <section className="exercise-library__controls" aria-label="Search and filter exercises">
        <div className="exercise-library__toolbar">
          <div className="exercise-search">
            <label className="exercise-sr-only" htmlFor="exercise-search-input">Search exercises</label>
            <Search className="exercise-search__icon" aria-hidden="true" />
            <input
              autoComplete="off"
              id="exercise-search-input"
              onChange={(event) => updateSearchParam('q', event.target.value)}
              placeholder="Search exercises"
              type="search"
              value={query}
            />
            {query && (
              <button
                aria-label="Clear search"
                className="exercise-search__clear"
                onClick={() => updateSearchParam('q', '')}
                type="button"
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>

          <label className="equipment-select">
            <span>Equipment</span>
            <select
              aria-label="Filter by equipment"
              onChange={(event) => updateSearchParam('equipment', event.target.value)}
              value={selectedEquipment}
            >
              <option value="all">All equipment</option>
              {equipmentCategories.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
        </div>

        <div className="exercise-muscle-filter">
          <p className="exercise-filter-label">MUSCLE GROUP</p>
          <div className="exercise-muscle-filter__scroll" role="group" aria-label="Filter by muscle group">
            {muscleFilterOptions.map(({ id, name }) => {
              const isSelected = selectedMuscle === id
              return (
                <button
                  aria-pressed={isSelected}
                  className={`exercise-filter-pill${isSelected ? ' is-selected' : ''}`}
                  key={id}
                  onClick={() => updateSearchParam('muscle', id)}
                  type="button"
                >
                  {isSelected && <Check aria-hidden="true" className="exercise-filter-pill__check" />}
                  {name}
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section className="exercise-results" aria-labelledby="exercise-results-heading">
        <h2 className="exercise-results__count" id="exercise-results-heading" aria-live="polite">
          {exercises.length} {exercises.length === 1 ? 'EXERCISE' : 'EXERCISES'}
        </h2>
        {exercises.length ? (
          <ul className="exercise-grid">
            {exercises.map((exercise) => (
              <ExerciseCard
                detailSearch={location.search}
                exercise={exercise}
                key={exercise.id}
              />
            ))}
          </ul>
        ) : (
          <div className="exercise-empty-state">
            <Search aria-hidden="true" />
            <h3>No exercises found.</h3>
            <p>Try another search or clear your filters.</p>
            <button className="exercise-empty-state__clear" onClick={clearFilters} type="button">
              Clear filters
            </button>
          </div>
        )}
      </section>

    </div>
  )
}

export default ExerciseLibraryPage
