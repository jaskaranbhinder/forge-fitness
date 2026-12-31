import { memo, useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getExerciseById, getMuscleLabel } from '../../utils/exercises.js'
import { canCompleteSet, isSupportedWorkoutExercise } from '../../utils/workouts.js'
import ExerciseImage from '../common/ExerciseImage.jsx'
import ProgressionTargetPanel from './ProgressionTargetPanel.jsx'
import { extractExerciseSessions } from '../../utils/exercisePerformance.js'
import { getProgressionRecommendation } from '../../utils/progression.js'

function WorkoutExerciseCard({ item, index, onSetChange, onAddSet, history, progressionSettings, targetEntry, onTargetSave, onTargetDismiss, onTargetRemove }) {
  const [expanded, setExpanded] = useState(true)
  const [weightDrafts, setWeightDrafts] = useState({})
  const [repDrafts, setRepDrafts] = useState({})
  const exercise = getExerciseById(item.exerciseId)
  const supported = isSupportedWorkoutExercise(item.exerciseId)
  const completed = item.sets.filter((set) => set.completed).length
  const pastSessions = useMemo(() => extractExerciseSessions(item.exerciseId, history), [item.exerciseId, history])
  const recommendation = useMemo(() => getProgressionRecommendation({
    exerciseId: item.exerciseId,
    exerciseSessions: pastSessions,
    plannedSetCount: item.plannedSets,
    settings: progressionSettings,
  }), [item.exerciseId, item.plannedSets, pastSessions, progressionSettings])
  if (!exercise) return null

  return (
    <article className="active-exercise" aria-labelledby={`active-exercise-${item.id}`}>
      <header className="active-exercise__header">
        <ExerciseImage className="active-exercise__image" exercise={exercise} />
        <div className="active-exercise__identity">
          <p className="active-exercise__position">EXERCISE {String(index + 1).padStart(2, '0')}</p>
          <h2 id={`active-exercise-${item.id}`}><Link to={`/exercises/${exercise.id}`}>{exercise.name}</Link></h2>
          <p>{getMuscleLabel(exercise.primaryMuscle)} <span aria-hidden="true">·</span> {completed}/{item.sets.length} sets{item.plannedReps ? <> <span aria-hidden="true">·</span> Plan: {item.plannedReps} reps</> : null}</p>
        </div>
        <button className="active-exercise__expand" type="button" aria-expanded={expanded} aria-controls={expanded && supported ? `set-list-${item.id}` : undefined} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${exercise.name} sets`} onClick={() => setExpanded((value) => !value)}>
          {expanded ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </button>
      </header>

      <ProgressionTargetPanel
        entry={targetEntry}
        exercise={exercise}
        item={item}
        onDismiss={(dismissed) => onTargetDismiss(item, dismissed)}
        onRemove={() => onTargetRemove(item)}
        onSave={(target) => onTargetSave(item, target)}
        recommendation={recommendation}
      />

      {expanded && supported ? (
        <>
          <div className="workout-set-table" id={`set-list-${item.id}`} role="group" aria-label={`Sets for ${exercise.name}`}>
            <div className="workout-set-table__labels" aria-hidden="true"><span>SET</span><span>WEIGHT (KG)</span><span>REPS</span><span>DONE</span></div>
            {item.sets.map((set, setIndex) => (
              <div className={`workout-set-row${set.completed ? ' is-complete' : ''}`} key={set.id}>
                <span className="workout-set-row__number" aria-label={`Set ${setIndex + 1}`}>{String(setIndex + 1).padStart(2, '0')}</span>
                <label className="workout-set-row__input">
                  <span className="workout-sr-only">Weight in kilograms for {exercise.name}, set {setIndex + 1}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    placeholder="kg"
                    value={Object.hasOwn(weightDrafts, set.id) ? weightDrafts[set.id] : set.weightKg ?? ''}
                    onBlur={() => setWeightDrafts((current) => {
                      if (!Object.hasOwn(current, set.id)) return current
                      const next = { ...current }
                      delete next[set.id]
                      return next
                    })}
                    onChange={(event) => {
                      const raw = event.target.value
                      if (raw === '') {
                        setWeightDrafts((current) => ({ ...current, [set.id]: raw }))
                        onSetChange(item.id, set.id, { weightKg: null, completed: false, completedAt: null })
                      } else if (Number.isFinite(Number(raw)) && Number(raw) >= 0) {
                        setWeightDrafts((current) => ({ ...current, [set.id]: raw }))
                        onSetChange(item.id, set.id, { weightKg: Number(raw), completed: false, completedAt: null })
                      }
                      else {
                        const previousValue = String(set.weightKg ?? '')
                        setWeightDrafts((current) => ({ ...current, [set.id]: previousValue }))
                        event.currentTarget.value = previousValue
                      }
                    }}
                  />
                </label>
                <label className="workout-set-row__input">
                  <span className="workout-sr-only">Repetitions for {exercise.name}, set {setIndex + 1}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    placeholder="reps"
                    value={Object.hasOwn(repDrafts, set.id) ? repDrafts[set.id] : set.reps ?? ''}
                    onBlur={() => setRepDrafts((current) => {
                      if (!Object.hasOwn(current, set.id)) return current
                      const next = { ...current }
                      delete next[set.id]
                      return next
                    })}
                    onChange={(event) => {
                      const raw = event.target.value
                      if (raw === '') {
                        setRepDrafts((current) => ({ ...current, [set.id]: raw }))
                        onSetChange(item.id, set.id, { reps: null, completed: false, completedAt: null })
                      } else if (Number.isInteger(Number(raw)) && Number(raw) >= 1) {
                        setRepDrafts((current) => ({ ...current, [set.id]: raw }))
                        onSetChange(item.id, set.id, { reps: Number(raw), completed: false, completedAt: null })
                      }
                      else {
                        const previousValue = String(set.reps ?? '')
                        setRepDrafts((current) => ({ ...current, [set.id]: previousValue }))
                        event.currentTarget.value = previousValue
                      }
                    }}
                  />
                </label>
                <button
                  className="workout-set-row__toggle"
                  type="button"
                  aria-label={`${set.completed ? 'Reopen' : 'Complete'} ${exercise.name}, set ${setIndex + 1}`}
                  aria-pressed={set.completed}
                  disabled={!set.completed && !canCompleteSet(set)}
                  onClick={() => onSetChange(item.id, set.id, set.completed
                    ? { completed: false, completedAt: null }
                    : { completed: true, completedAt: new Date().toISOString() })}
                >
                  {set.completed ? <><Check aria-hidden="true" /><span>Done</span></> : <span>Mark</span>}
                </button>
              </div>
            ))}
          </div>
          {exercise.trackingType === 'reps_only' && <p className="active-exercise__hint">Enter 0 kg for bodyweight, then add your reps.</p>}
          <button className="active-exercise__add-set" type="button" onClick={() => onAddSet(item.id)}>
            <Plus aria-hidden="true" /> Add set
          </button>
        </>
      ) : expanded ? (
        <p className="active-exercise__unsupported">This exercise uses {exercise.trackingType.replaceAll('_', ' ')} tracking. Specialized logging is not available yet; it will not count toward set progress.</p>
      ) : null}
    </article>
  )
}

export default memo(WorkoutExerciseCard)
