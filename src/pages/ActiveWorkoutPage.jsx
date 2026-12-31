import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Clock3, X } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import WorkoutExerciseCard from '../components/workout/WorkoutExerciseCard.jsx'
import WorkoutTimer from '../components/workout/WorkoutTimer.jsx'
import { getWorkoutProgress, loadActiveWorkout, loadWorkoutHistory, saveActiveWorkout, updateWorkoutSet, addWorkoutSet, finishWorkout } from '../utils/workouts.js'
import { readProgressionSettings } from '../utils/progression.js'
import { clearWorkoutTargets, dismissWorkoutRecommendation, loadWorkoutTargetState, removeWorkoutTarget, saveWorkoutTarget } from '../utils/workoutTargets.js'
import '../styles/workout.css'

function ActiveWorkoutPage() {
  const navigate = useNavigate()
  const [session, setSession] = useState(() => loadActiveWorkout())
  const sessionRef = useRef(session)
  const [history] = useState(loadWorkoutHistory)
  const [progressionSettingsState] = useState(readProgressionSettings)
  const [targetState, setTargetState] = useState(() => loadWorkoutTargetState(session?.id ?? ''))
  const [storageError, setStorageError] = useState('')
  const [targetStorageError, setTargetStorageError] = useState(() => targetState.error ? 'Saved targets could not be read from this device. Actual workout logging is unaffected.' : '')
  const [showFinish, setShowFinish] = useState(false)
  const [finishElapsed, setFinishElapsed] = useState('')
  const dialogRef = useRef(null)
  const finishButtonRef = useRef(null)
  const dialogWasOpen = useRef(false)
  const [finishError, setFinishError] = useState('')
  const progress = useMemo(() => getWorkoutProgress(session), [session])
  const incompleteSets = Math.max(0, progress.totalSets - progress.completedSets)

  useEffect(() => {
    if (!showFinish) {
      if (dialogWasOpen.current) finishButtonRef.current?.focus()
      dialogWasOpen.current = false
      return undefined
    }
    dialogWasOpen.current = true
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setShowFinish(false)
        return
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll('button:not(:disabled)')]
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    dialogRef.current?.querySelector('button')?.focus()
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [showFinish])

  const persist = useCallback((next) => {
    sessionRef.current = next
    setSession(next)
    setStorageError(saveActiveWorkout(next) ? '' : 'This change is visible but could not be saved. Check device storage before leaving this workout.')
  }, [])

  const handleSetChange = useCallback((exerciseId, setId, updates) => {
    persist(updateWorkoutSet(sessionRef.current, exerciseId, setId, updates))
  }, [persist])
  const handleAddSet = useCallback((exerciseId) => {
    persist(addWorkoutSet(sessionRef.current, exerciseId))
  }, [persist])

  function refreshTargets() {
    const next = loadWorkoutTargetState(sessionRef.current?.id ?? '')
    setTargetState(next)
    setTargetStorageError(next.error ? 'Saved targets could not be read from this device. Actual workout logging is unaffected.' : '')
  }

  function handleTargetSave(item, target) {
    const result = saveWorkoutTarget(session.id, item.id, target)
    if (!result.ok) {
      setTargetStorageError('This target could not be saved on this device. Your actual set entries were not changed.')
      return false
    }
    setTargetStorageError('')
    refreshTargets()
    return true
  }

  function handleTargetDismiss(item, dismissed) {
    const result = dismissed
      ? dismissWorkoutRecommendation(session.id, item.id, item.exerciseId)
      : removeWorkoutTarget(session.id, item.id)
    if (!result.ok) {
      setTargetStorageError('This preference could not be saved on this device. Your actual set entries were not changed.')
      return false
    }
    setTargetStorageError('')
    refreshTargets()
    return true
  }

  function handleTargetRemove(item) {
    const result = removeWorkoutTarget(session.id, item.id)
    if (!result.ok) {
      setTargetStorageError('This target could not be removed from this device. Your actual set entries are unchanged.')
      return
    }
    setTargetStorageError('')
    refreshTargets()
  }

  if (!session) {
    return <Navigate to="/workout" replace />
  }

  function handleFinish() {
    if (!progress.completedSets) {
      setFinishError('No sets are complete. Finish this workout anyway? Your entered values will remain incomplete.')
      return
    }
    if (incompleteSets) {
      setFinishError(`${incompleteSets} supported ${incompleteSets === 1 ? 'set is' : 'sets are'} incomplete. You can continue or finish and keep them incomplete.`)
      return
    }
    completeWorkout()
  }

  function completeWorkout() {
    const result = finishWorkout(session)
    if (!result.ok) {
      setFinishError('The workout could not be saved to history. Your active workout is still available. Please retry.')
      return
    }
    clearWorkoutTargets(session.id)
    navigate(`/workout/summary/${result.session.id}`, { replace: true })
  }

  function formatElapsedAt(now) {
    const startedAt = Date.parse(session.startedAt)
    const elapsed = Number.isFinite(startedAt) ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0
    const hours = Math.floor(elapsed / 3600)
    const minutes = Math.floor((elapsed % 3600) / 60)
    const seconds = elapsed % 60
    return hours
      ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  }

  return (
    <div className="active-workout">
      <Link className="workout-back-link" to="/"><ArrowLeft aria-hidden="true" /> Home</Link>
      <header className="active-workout__page-header">
        <div className="active-workout__heading">
          <p className="page__eyebrow">ACTIVE WORKOUT</p>
          <h1>{session.title}</h1>
          <p className="active-workout__status"><span aria-hidden="true" /> In progress</p>
        </div>
        <div className="active-workout__clock"><Clock3 aria-hidden="true" /><WorkoutTimer startedAt={session.startedAt} /></div>
      </header>

      <section className="workout-progress" aria-label="Workout progress">
        <div className="workout-progress__top">
          <div><p className="workout-progress__label">SUPPORTED SETS</p><strong>{progress.completedSets}<span> / {progress.totalSets}</span></strong></div>
          <div><p className="workout-progress__label">EXERCISES</p><strong>{progress.completedExercises}<span> / {progress.totalExercises}</span></strong></div>
          <strong className="workout-progress__percent">{progress.percent}%</strong>
        </div>
        <div className="workout-progress__track" role="progressbar" aria-label="Supported set completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress.percent}>
          <span style={{ width: `${progress.percent}%` }} />
        </div>
      </section>

      {storageError && <p className="workout-error" role="alert">{storageError}</p>}
      {targetStorageError && <p className="workout-error" role="alert">{targetStorageError}</p>}

      <section className="active-workout__exercise-list" aria-label="Workout exercises">
        {session.exercises.map((item, index) => (
          <WorkoutExerciseCard
            index={index}
            item={item}
            key={item.id}
            history={history}
            progressionSettings={progressionSettingsState.settings}
            targetEntry={targetState.targets[item.id]?.target?.exerciseId === item.exerciseId || !targetState.targets[item.id]?.target ? targetState.targets[item.id] : undefined}
            onTargetSave={handleTargetSave}
            onTargetDismiss={handleTargetDismiss}
            onTargetRemove={handleTargetRemove}
            onAddSet={handleAddSet}
            onSetChange={handleSetChange}
          />
        ))}
      </section>

      <div className="active-workout__finish-wrap">
        <button className="workout-finish-button" ref={finishButtonRef} type="button" onClick={() => { setFinishElapsed(formatElapsedAt(Date.now())); setShowFinish(true); setFinishError('') }}>
          <Check aria-hidden="true" /> Finish workout
        </button>
      </div>

      {showFinish && (
        <div className="workout-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowFinish(false) }}>
          <section className="workout-dialog" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="finish-dialog-title">
            <button className="workout-dialog__close" type="button" aria-label="Close finish confirmation" onClick={() => setShowFinish(false)}><X aria-hidden="true" /></button>
            <p className="page__eyebrow">FINISH SESSION</p>
            <h2 id="finish-dialog-title">Finish {session.title}?</h2>
            <dl className="workout-dialog__stats">
              <div><dt>Duration</dt><dd><time>{finishElapsed}</time></dd></div>
              <div><dt>Sets complete</dt><dd>{progress.completedSets} / {progress.totalSets}</dd></div>
              <div><dt>Incomplete</dt><dd>{incompleteSets}</dd></div>
            </dl>
            {finishError && <p className="workout-dialog__warning" role="alert">{finishError}</p>}
            <div className="workout-dialog__actions">
              {finishError && <button className="workout-button workout-button--quiet" type="button" onClick={() => { setShowFinish(false); setFinishError('') }}>Continue workout</button>}
              <button className="workout-button workout-button--primary" type="button" onClick={() => { if (!finishError) handleFinish(); else completeWorkout() }}>
                {finishError ? 'Finish anyway' : progress.completedSets ? 'Confirm finish' : 'Review finish'}
              </button>
            </div>
            {!finishError && <p className="workout-dialog__note">Your recorded sets will be saved. Incomplete sets stay incomplete.</p>}
          </section>
        </div>
      )}
    </div>
  )
}

export default ActiveWorkoutPage
