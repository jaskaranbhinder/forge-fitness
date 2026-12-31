import { ArrowDown, ArrowLeft, ArrowUp, Minus, Moon, Plus, Save, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router-dom'
import RoutineExerciseSelector from '../components/routine/RoutineExerciseSelector.jsx'
import { routineDays } from '../data/routineDays.js'
import { getExerciseById } from '../utils/exercises.js'
import {
  addExercisesToDay,
  getRoutineDay,
  getTotalPlannedSets,
  loadWeeklyRoutine,
  MAX_PLANNED_SETS,
  MIN_PLANNED_SETS,
  moveExerciseInDay,
  removeExerciseFromDay,
  saveWeeklyRoutine,
  setDayRestMode,
  setPlannedSets,
} from '../utils/routine.js'
import ExerciseImage from '../components/common/ExerciseImage.jsx'
import '../styles/routine.css'

function copyDay(day) {
  return { ...day, exercises: day.exercises.map((item) => ({ ...item })) }
}

function RoutineDayPage() {
  const { dayId } = useParams()
  const navigate = useNavigate()
  const [savedRoutine] = useState(() => loadWeeklyRoutine())
  const dayDefinition = routineDays.find((day) => day.id === dayId)
  const savedDay = getRoutineDay(savedRoutine, dayId)
  const [draft, setDraft] = useState(() => (savedDay ? copyDay(savedDay) : null))
  const [isSelectingExercises, setIsSelectingExercises] = useState(false)
  const [saveError, setSaveError] = useState('')
  const allowNavigation = useRef(false)
  const isDirty = Boolean(savedDay && draft && JSON.stringify(draft) !== JSON.stringify(savedDay))
  const blocker = useBlocker(useCallback(() => isDirty && !allowNavigation.current, [isDirty]))
  const plannedSets = useMemo(() => getTotalPlannedSets(draft), [draft])

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm('Discard unsaved routine changes and leave this day?')) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    if (!isDirty) return undefined
    const preventDiscard = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', preventDiscard)
    return () => window.removeEventListener('beforeunload', preventDiscard)
  }, [isDirty])

  if (!dayDefinition || !savedDay || !draft) {
    return (
      <div className="routine-page routine-not-found">
        <Link className="routine-back-link" to="/routine"><ArrowLeft aria-hidden="true" /> Back to routine</Link>
        <p className="page__eyebrow">WEEKLY PLAN</p>
        <h1>Day not found.</h1>
        <p className="page__description">Choose a day from your weekly routine.</p>
      </div>
    )
  }

  function updateDraft(updater) {
    setDraft((current) => (current ? updater(current) : current))
    setSaveError('')
  }

  function toggleRestDay() {
    const enablingRest = !draft.isRestDay
    if (enablingRest && draft.exercises.length) {
      const confirmed = window.confirm(
        `Mark ${dayDefinition.name} as a rest day and remove ${draft.exercises.length} planned ${draft.exercises.length === 1 ? 'exercise' : 'exercises'} from this draft?`,
      )
      if (!confirmed) return
    }
    updateDraft((current) => setDayRestMode(current, enablingRest))
    setIsSelectingExercises(false)
  }

  function saveDay() {
    const nextRoutine = {
      ...savedRoutine,
      days: savedRoutine.days.map((day) => (
        day.dayId === dayId ? { ...draft, title: draft.title.trim() } : day
      )),
    }
    if (!saveWeeklyRoutine(nextRoutine)) {
      setSaveError('Your routine could not be saved on this device. Check storage availability and try again.')
      return
    }
    allowNavigation.current = true
    navigate('/routine')
  }

  function addSelectedExercises(exerciseIds) {
    updateDraft((current) => addExercisesToDay(current, exerciseIds))
    setIsSelectingExercises(false)
  }

  return (
    <div className="routine-page routine-editor">
      <Link className="routine-back-link" to="/routine"><ArrowLeft aria-hidden="true" /> Weekly routine</Link>

      <header className="page__header routine-page__header">
        <p className="page__eyebrow">EDIT DAY</p>
        <h1>{dayDefinition.name}</h1>
        <p className="page__description">Plan the exercises and working sets for this day.</p>
      </header>

      <div className="routine-editor__mode-row">
        <div>
          <p className="routine-editor__mode-label">DAY TYPE</p>
          <p className="routine-editor__mode-value">{draft.isRestDay ? 'Rest day' : 'Training day'}</p>
        </div>
        <button
          className={`routine-rest-toggle${draft.isRestDay ? ' is-active' : ''}`}
          type="button"
          aria-pressed={draft.isRestDay}
          onClick={toggleRestDay}
        >
          <Moon aria-hidden="true" />
          {draft.isRestDay ? 'Make training day' : 'Mark as rest day'}
        </button>
      </div>

      {draft.isRestDay ? (
        <section className="routine-rest-panel" aria-label="Rest day status">
          <Moon aria-hidden="true" />
          <div>
            <h2>Recovery day</h2>
            <p>No exercises are planned for {dayDefinition.name}.</p>
          </div>
        </section>
      ) : (
        <>
          <label className="routine-title-field">
            <span>Workout title <span>(optional)</span></span>
            <input
              type="text"
              maxLength={60}
              value={draft.title}
              onChange={(event) => updateDraft((current) => ({ ...current, title: event.target.value }))}
              placeholder="For example, Upper body"
            />
          </label>

          <section className="routine-exercises" aria-labelledby="routine-exercises-heading">
            <div className="routine-exercises__heading">
              <div>
                <p className="page__eyebrow">PLANNED EXERCISES</p>
                <h2 id="routine-exercises-heading">{draft.exercises.length} {draft.exercises.length === 1 ? 'exercise' : 'exercises'}</h2>
              </div>
              <p className="routine-exercises__total"><strong>{plannedSets}</strong> planned {plannedSets === 1 ? 'set' : 'sets'}</p>
            </div>

            {draft.exercises.length ? (
              <ol className="routine-exercise-list">
                {draft.exercises.map((item, index) => {
                  const exercise = getExerciseById(item.exerciseId)
                  if (!exercise) return null
                  return (
                    <li className="routine-exercise-row" key={item.exerciseId}>
                      <span className="routine-exercise-row__position">{String(index + 1).padStart(2, '0')}</span>
                      <ExerciseImage className="routine-exercise-row__image" exercise={exercise} />
                      <div className="routine-exercise-row__copy">
                        <h3>{exercise.name}</h3>
                        <p>{item.plannedSets} planned {item.plannedSets === 1 ? 'set' : 'sets'}</p>
                      </div>
                      <div className="routine-set-control" aria-label={`Planned sets for ${exercise.name}`}>
                        <button
                          type="button"
                          disabled={item.plannedSets <= MIN_PLANNED_SETS}
                          aria-label={`Decrease planned sets for ${exercise.name}`}
                          onClick={() => updateDraft((current) => setPlannedSets(current, item.exerciseId, item.plannedSets - 1))}
                        ><Minus aria-hidden="true" /></button>
                        <output aria-label={`${item.plannedSets} planned sets`}>{item.plannedSets}</output>
                        <button
                          type="button"
                          disabled={item.plannedSets >= MAX_PLANNED_SETS}
                          aria-label={`Increase planned sets for ${exercise.name}`}
                          onClick={() => updateDraft((current) => setPlannedSets(current, item.exerciseId, item.plannedSets + 1))}
                        ><Plus aria-hidden="true" /></button>
                      </div>
                      <div className="routine-exercise-row__order">
                        <button
                          type="button"
                          disabled={index === 0}
                          aria-label={`Move ${exercise.name} up`}
                          onClick={() => updateDraft((current) => moveExerciseInDay(current, item.exerciseId, -1))}
                        ><ArrowUp aria-hidden="true" /></button>
                        <button
                          type="button"
                          disabled={index === draft.exercises.length - 1}
                          aria-label={`Move ${exercise.name} down`}
                          onClick={() => updateDraft((current) => moveExerciseInDay(current, item.exerciseId, 1))}
                        ><ArrowDown aria-hidden="true" /></button>
                      </div>
                      <button
                        className="routine-exercise-row__remove"
                        type="button"
                        aria-label={`Remove ${exercise.name}`}
                        onClick={() => updateDraft((current) => removeExerciseFromDay(current, item.exerciseId))}
                      ><Trash2 aria-hidden="true" /></button>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <div className="routine-day-empty">
                <h3>No exercises added.</h3>
                <p>Choose movements to build your plan for this day.</p>
              </div>
            )}

            {!isSelectingExercises && (
              <button className="routine-add-exercises" type="button" onClick={() => setIsSelectingExercises(true)}>
                <Plus aria-hidden="true" /> Add exercises
              </button>
            )}

            {isSelectingExercises && (
              <RoutineExerciseSelector
                existingExerciseIds={draft.exercises.map(({ exerciseId }) => exerciseId)}
                onCancel={() => setIsSelectingExercises(false)}
                onConfirm={addSelectedExercises}
              />
            )}
          </section>
        </>
      )}

      <div className="routine-editor__footer">
        {saveError && <p className="routine-editor__error" role="alert">{saveError}</p>}
        <div className="routine-editor__actions">
          <Link className="routine-button routine-button--quiet" to="/routine">Cancel</Link>
          <button className="routine-button routine-button--primary" type="button" onClick={saveDay}>
            <Save aria-hidden="true" /> Save day
          </button>
        </div>
        <p className="routine-editor__save-note">Changes are saved only when you choose Save day.</p>
      </div>
    </div>
  )
}

export default RoutineDayPage
