import { ArrowLeft, Award, Check, CircleDashed, Dumbbell, Home, RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ExerciseImage from '../components/common/ExerciseImage.jsx'
import { getExerciseById, getMuscleLabel } from '../utils/exercises.js'
import { getWorkoutProgress, getWorkoutVolume, isSupportedWorkoutExercise, loadWorkoutHistory } from '../utils/workouts.js'
import { deleteCompletedWorkout } from '../utils/workoutHistory.js'
import { getPersonalRecordData, getPersonalRecordEventsForSession } from '../utils/personalRecords.js'
import '../styles/workout.css'

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60
  return hours ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${minutes}m ${String(remainder).padStart(2, '0')}s`
}

function formatDate(value, options) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(value))
}

function formatRecordValue(event, value = event.value) {
  if (event.recordType === 'heaviest_external_load') return `${value} kg × ${event.repetitions} reps`
  if (event.recordType === 'reps_at_load') return `${value} reps at ${event.loadKg === 0 ? 'bodyweight' : `${event.loadKg} kg`}`
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)} kg`
}

function recordTypeLabel(recordType) {
  if (recordType === 'heaviest_external_load') return 'Heaviest external load'
  if (recordType === 'reps_at_load') return 'Repetitions at fixed load'
  return 'Exercise session volume'
}

function formatRecordDifference(event) {
  const difference = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(event.difference)
  if (event.recordType === 'reps_at_load') return `+${difference} reps`
  return `+${difference} kg`
}

function WorkoutSummaryPage() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [deleteError, setDeleteError] = useState('')
  const history = loadWorkoutHistory()
  const session = history.find((item) => item.id === sessionId)
  if (!session) {
    return (
      <section className="workout-summary workout-summary--missing">
        <p className="page__eyebrow">WORKOUT SUMMARY</p>
        <h1>Workout not found.</h1>
        <p className="page__description">This saved session is not available on this device.</p>
        <Link className="workout-button workout-button--primary" to="/"><Home aria-hidden="true" /> Return home</Link>
      </section>
    )
  }

  const progress = getWorkoutProgress(session)
  const volume = getWorkoutVolume(session)
  const unsupportedCount = session.exercises.filter((item) => !isSupportedWorkoutExercise(item.exerciseId)).length
  const recordEvents = getPersonalRecordEventsForSession(getPersonalRecordData(history), session.id)
  const recordsByExercise = recordEvents.reduce((groups, event) => {
    const events = groups.get(event.exerciseId) ?? []
    events.push(event)
    groups.set(event.exerciseId, events)
    return groups
  }, new Map())

  function removeSession() {
    const confirmed = window.confirm(`Permanently delete “${session.title}” from this browser’s workout history? This will not change your routine or active workout.`)
    if (!confirmed) return
    const result = deleteCompletedWorkout(session.id)
    if (result.ok) navigate('/progress/history', { replace: true })
    else if (result.reason === 'not-found') navigate('/progress/history', { replace: true })
    else setDeleteError('This workout could not be deleted from this device. Please try again.')
  }

  return (
    <div className="workout-summary">
      <Link className="workout-back-link" to="/progress/history"><ArrowLeft aria-hidden="true" /> Workout history</Link>
      <header className="workout-summary__header">
        <p className="page__eyebrow">WORKOUT COMPLETE</p>
        <h1>{session.title}</h1>
        <p className="page__description"><time dateTime={session.finishedAt}>{formatDate(session.finishedAt, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</time></p>
      </header>

      <section className="workout-summary__metrics" aria-label="Workout totals">
        <article><span>Duration</span><strong>{formatDuration(session.durationSeconds)}</strong></article>
        <article><span>Exercises</span><strong>{session.exercises.length}</strong></article>
        <article><span>Sets completed</span><strong>{progress.completedSets}<small> / {progress.totalSets}</small></strong></article>
        <article><span>Completion</span><strong>{progress.percent}%</strong></article>
        <article className="workout-summary__volume"><span>Training volume</span><strong>{new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(volume)} kg</strong></article>
      </section>
      <p className="workout-summary__volume-note">Volume sums completed supported sets (kg × reps); it is a simple training metric.</p>

      <section className="workout-summary__exercises" aria-labelledby="summary-exercises-heading">
        <div className="workout-summary__section-title"><div><p className="page__eyebrow">SESSION DETAIL</p><h2 id="summary-exercises-heading">Exercise breakdown</h2></div><Dumbbell aria-hidden="true" /></div>
        {session.exercises.map((item) => {
          const exercise = getExerciseById(item.exerciseId)
          const supported = isSupportedWorkoutExercise(item.exerciseId)
          if (!exercise) return null
          return (
            <article className="summary-exercise" key={item.id}>
              <div className="summary-exercise__heading">
                <ExerciseImage className="summary-exercise__image" exercise={exercise} />
                <div><h3>{exercise.name}</h3><p>{getMuscleLabel(exercise.primaryMuscle)} <span aria-hidden="true">·</span> {item.plannedSets} planned {item.plannedSets === 1 ? 'set' : 'sets'}</p></div>
              </div>
              {supported ? (
                <ol className="summary-set-list">
                  {item.sets.map((set, index) => (
                    <li className={set.completed ? 'is-complete' : 'is-incomplete'} key={set.id}>
                      <span>{set.completed ? <Check aria-hidden="true" /> : <CircleDashed aria-hidden="true" />} Set {index + 1}</span>
                      <strong>{set.weightKg === null ? '—' : `${set.weightKg} kg`} <span>×</span> {set.reps === null ? '—' : `${set.reps} reps`}</strong>
                      <small>{set.completed ? 'Complete' : 'Incomplete'}</small>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="summary-exercise__unsupported">Specialized tracking is not supported for this exercise. No sets were counted.</p>
              )}
            </article>
          )
        })}
        {unsupportedCount > 0 && <p className="workout-summary__unsupported-note">{unsupportedCount} exercise{unsupportedCount === 1 ? '' : 's'} used unsupported tracking and were excluded from set progress and volume.</p>}
      </section>

      {recordEvents.length > 0 && (
        <section className="workout-record-events" aria-labelledby="workout-record-events-heading">
          <div className="workout-summary__section-title"><div><p className="page__eyebrow">SESSION MILESTONES</p><h2 id="workout-record-events-heading">Records this workout</h2></div><Award aria-hidden="true" /></div>
          {[...recordsByExercise.entries()].map(([exerciseId, events]) => (
            <article className="workout-record-events__exercise" key={exerciseId}>
              <h3>{events[0].exerciseName}</h3>
              <ul>{events.map((event) => (
                <li key={event.id}>
                  <div><strong>{event.eventType === 'broken_record' ? 'New personal record' : 'First recorded best'}</strong><span>{recordTypeLabel(event.recordType)}</span></div>
                  <p>{event.eventType === 'broken_record' ? <><span>{formatRecordValue(event, event.previousValue)}</span><span aria-hidden="true"> → </span></> : null}<strong>{formatRecordValue(event)}</strong>{event.eventType === 'broken_record' && <small>{formatRecordDifference(event)}</small>}</p>
                </li>
              ))}</ul>
            </article>
          ))}
          <p className="workout-record-events__note">These milestones are recalculated from completed workout history.</p>
          <Link className="workout-record-events__link" to="/records">View all records and achievements</Link>
        </section>
      )}

      <footer className="workout-summary__actions">
        <Link className="workout-button workout-button--primary" to="/"><Home aria-hidden="true" /> Return home</Link>
        <Link className="workout-button workout-button--quiet" to="/routine"><RotateCcw aria-hidden="true" /> Weekly routine</Link>
        <button className="workout-button workout-button--danger" type="button" onClick={removeSession}><Trash2 aria-hidden="true" /> Delete workout</button>
      </footer>
      {deleteError && <p className="workout-error" role="alert">{deleteError}</p>}
      <p className="workout-summary__times">Started {formatDate(session.startedAt, { hour: 'numeric', minute: '2-digit' })} · Finished {formatDate(session.finishedAt, { hour: 'numeric', minute: '2-digit' })}</p>
    </div>
  )
}

export default WorkoutSummaryPage
