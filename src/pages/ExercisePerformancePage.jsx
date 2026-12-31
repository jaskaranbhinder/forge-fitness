import { ArrowLeft, Check, CircleDashed, Dumbbell, History, Settings2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ExerciseImage from '../components/common/ExerciseImage.jsx'
import ExerciseTrendChart from '../components/performance/ExerciseTrendChart.jsx'
import { getEquipmentLabel, getExerciseById, getMuscleLabel } from '../utils/exercises.js'
import { getExercisePerformanceStats, extractExerciseSessions } from '../utils/exercisePerformance.js'
import { isSupportedWorkoutExercise, loadWorkoutHistory } from '../utils/workouts.js'
import { formatWorkoutDate } from '../utils/workoutHistory.js'
import { getRoutineDayForDate, loadWeeklyRoutine } from '../utils/routine.js'
import { getProgressionRecommendation, readProgressionSettings } from '../utils/progression.js'
import { getPersonalRecordData } from '../utils/personalRecords.js'
import '../styles/performance.css'

function formatKg(value) {
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)} kg`
}

function PerformanceStat({ label, value, detail }) {
  return <div className="performance-stat"><dt>{label}</dt><dd>{value}</dd>{detail && <small>{detail}</small>}</div>
}

function ExercisePerformancePage() {
  const { exerciseId } = useParams()
  const [history] = useState(loadWorkoutHistory)
  const [range, setRange] = useState('all')
  const [metric, setMetric] = useState('weight')
  const [today] = useState(() => new Date())
  const [routine] = useState(loadWeeklyRoutine)
  const [progressionSettingsState] = useState(readProgressionSettings)
  const exercise = getExerciseById(exerciseId)
  const exerciseSessions = extractExerciseSessions(exerciseId, history)
  const stats = getExercisePerformanceStats(exerciseSessions)
  const personalRecord = getPersonalRecordData(history).records.find((record) => record.exerciseId === exerciseId) ?? null

  if (!exercise) {
    return <section className="performance-page performance-empty"><Link className="exercise-back-link" to="/exercises"><ArrowLeft aria-hidden="true" /> Back to exercises</Link><p className="page__eyebrow">EXERCISE PERFORMANCE</p><h1>Exercise not found.</h1><p>This movement isn&apos;t in the exercise library.</p><Link className="performance-action" to="/exercises">Browse exercises</Link></section>
  }

  const supported = isSupportedWorkoutExercise(exercise.id)
  const scheduledToday = getRoutineDayForDate(today, routine)?.exercises.find((item) => item.exerciseId === exercise.id)
  const routineCounts = routine.days.flatMap((day) => day.exercises.filter((item) => item.exerciseId === exercise.id).map((item) => item.plannedSets))
  const uniqueRoutineCounts = [...new Set(routineCounts)]
  const plannedSetCount = scheduledToday?.plannedSets ?? (uniqueRoutineCounts.length === 1 ? uniqueRoutineCounts[0] : undefined)
  const progression = getProgressionRecommendation({ exerciseId: exercise.id, exerciseSessions, plannedSetCount, settings: progressionSettingsState.settings })
  const performedSessions = stats.timesPerformed
  const hasIncompleteOnly = exerciseSessions.length > 0 && performedSessions === 0
  const statItems = [
    { label: 'Times performed', value: stats.timesPerformed },
    { label: 'Last performed', value: stats.lastPerformed ? formatWorkoutDate({ finishedAt: stats.lastPerformed.finishedAt }, { day: 'numeric', month: 'short', year: 'numeric' }) : '—' },
    { label: 'Heaviest completed set', value: stats.heaviestSet ? formatKg(stats.heaviestSet.weightKg) : '—', detail: stats.heaviestSet ? `${stats.heaviestSet.reps} reps · ${formatWorkoutDate({ finishedAt: stats.heaviestSet.finishedAt }, { day: 'numeric', month: 'short' })}` : undefined },
    { label: 'Highest-volume session', value: stats.highestVolumeSession ? formatKg(stats.highestVolumeSession.volumeKg) : '—', detail: stats.highestVolumeSession ? `${stats.highestVolumeSession.completedSets.length} completed sets · ${formatWorkoutDate({ finishedAt: stats.highestVolumeSession.finishedAt }, { day: 'numeric', month: 'short' })}` : undefined },
    { label: 'Completed sets', value: stats.completedSetCount },
    { label: 'Average repetitions', value: stats.averageReps === null ? '—' : stats.averageReps },
    { label: 'Total exercise volume', value: formatKg(stats.totalVolumeKg) },
  ]

  return (
    <div className="performance-page">
      <Link className="exercise-back-link" to={`/exercises/${exercise.id}`}><ArrowLeft aria-hidden="true" /> Exercise details</Link>
      <header className="performance-exercise-header">
        <ExerciseImage className="performance-exercise-header__image" exercise={exercise} fit="contain" loading="eager" />
        <div className="performance-exercise-header__copy">
          <p className="page__eyebrow">EXERCISE PERFORMANCE</p>
          <h1>{exercise.name}</h1>
          <p>{getMuscleLabel(exercise.primaryMuscle)} <span aria-hidden="true">·</span> {getEquipmentLabel(exercise.equipment)}</p>
        </div>
      </header>

      {!supported ? (
        <section className="performance-empty" aria-labelledby="performance-unsupported-heading">
          <Dumbbell aria-hidden="true" />
          <h2 id="performance-unsupported-heading">Performance tracking unavailable</h2>
          <p>This exercise uses {exercise.trackingType.replaceAll('_', ' ')} tracking. Exercise performance history currently supports weight and repetition records only.</p>
        </section>
      ) : (
        <>
          {stats.timesPerformed > 0 ? (
            <>
              <section className="performance-stat-section" aria-labelledby="performance-stat-heading">
                <div className="performance-section-heading"><div><p className="page__eyebrow">FROM COMPLETED WORKOUTS</p><h2 id="performance-stat-heading">Performance summary</h2></div></div>
                <dl className="performance-stat-grid">{statItems.map((item) => <PerformanceStat key={item.label} {...item} />)}</dl>
                {stats.heaviestSet?.weightKg === 0 && <p className="performance-stat-note">0 kg is the external weight you logged; it does not represent total bodyweight lifted.</p>}
              </section>
              {personalRecord && <section className="performance-personal-records" aria-labelledby="exercise-records-heading">
                <div className="performance-section-heading"><div><p className="page__eyebrow">ALL-TIME BESTS</p><h2 id="exercise-records-heading">Personal records</h2></div><Link to="/records">All records</Link></div>
                <dl>
                  {personalRecord.heaviestExternalLoad && <div><dt>Heaviest external load</dt><dd>{personalRecord.heaviestExternalLoad.value} kg × {personalRecord.heaviestExternalLoad.repetitions} reps <Link to={`/workout/summary/${personalRecord.heaviestExternalLoad.sessionId}`}>Workout</Link></dd></div>}
                  {personalRecord.fixedLoadRepsAtHeaviestLoad && <div><dt>{personalRecord.fixedLoadRepsAtHeaviestLoad.loadKg === 0 && !personalRecord.heaviestExternalLoad ? 'Bodyweight repetition best' : 'Repetitions at fixed load'}</dt><dd>{personalRecord.fixedLoadRepsAtHeaviestLoad.value} reps at {personalRecord.fixedLoadRepsAtHeaviestLoad.loadKg === 0 ? 'bodyweight' : `${personalRecord.fixedLoadRepsAtHeaviestLoad.loadKg} kg`} <Link to={`/workout/summary/${personalRecord.fixedLoadRepsAtHeaviestLoad.sessionId}`}>Workout</Link></dd></div>}
                  {personalRecord.exerciseSessionVolume && <div><dt>Exercise session-volume record</dt><dd>{formatKg(personalRecord.exerciseSessionVolume.value)} <Link to={`/workout/summary/${personalRecord.exerciseSessionVolume.sessionId}`}>Workout</Link></dd></div>}
                </dl>
              </section>}
              {progression.status !== 'disabled' && <section className="performance-progression" aria-labelledby="performance-progression-heading">
                <div className="performance-section-heading"><div><p className="page__eyebrow">OPTIONAL GUIDANCE</p><h2 id="performance-progression-heading">Next target</h2></div><Link aria-label="Progression settings" to="/settings"><Settings2 aria-hidden="true" /> Settings</Link></div>
                <p className="performance-progression__status">{progression.status.replaceAll('_', ' ')} <span>{progression.confidence.replaceAll('-', ' ')}</span></p>
                {progression.previousPerformance && <p className="performance-progression__previous">Previous completed sets: {progression.previousPerformance.sets.map((set) => `${set.weightKg} kg × ${set.reps}`).join(' · ')}</p>}
                <p>{progression.explanation}</p>
                {progression.suggestedTarget && <strong className="performance-progression__target">{progression.suggestedTarget.targetWeightKg === null ? 'Bodyweight' : `${progression.suggestedTarget.targetWeightKg} kg`} · {progression.suggestedTarget.targetSetCount} sets · {progression.suggestedTarget.targetMinReps}–{progression.suggestedTarget.targetMaxReps} reps</strong>}
                <small>This is a rule-based suggestion only. It does not create a workout target or change actual logging.</small>
              </section>}
              <ExerciseTrendChart exerciseName={exercise.name} exerciseSessions={exerciseSessions} metric={metric} onMetricChange={setMetric} onRangeChange={setRange} range={range} today={today} />
            </>
          ) : (
            <section className="performance-empty" aria-labelledby="performance-empty-heading">
              <History aria-hidden="true" />
              <h2 id="performance-empty-heading">{hasIncompleteOnly ? 'No completed sets recorded yet.' : 'No recorded performance yet.'}</h2>
              <p>{hasIncompleteOnly ? 'This exercise appears in completed workouts, but its sets were incomplete or did not contain valid weight and repetition values.' : 'Complete and finish a workout containing this exercise to see your recorded weights, repetitions, and session trends here.'}</p>
              <Link className="performance-action" to={`/exercises/${exercise.id}`}>Back to exercise details</Link>
            </section>
          )}

          {exerciseSessions.length > 0 && (
            <section className="performance-session-section" aria-labelledby="performance-sessions-heading">
              <div className="performance-section-heading"><div><p className="page__eyebrow">EXERCISE HISTORY</p><h2 id="performance-sessions-heading">Sessions</h2></div><span>{exerciseSessions.length} {exerciseSessions.length === 1 ? 'session' : 'sessions'}</span></div>
              <ol className="performance-session-list">
                {exerciseSessions.map((session) => (
                  <li className="performance-session" key={session.sessionId}>
                    <div className="performance-session__header"><div><p>{formatWorkoutDate({ finishedAt: session.finishedAt }, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p><h3>{session.workoutTitle}</h3></div><Link to={`/workout/summary/${session.sessionId}`}>Workout summary</Link></div>
                    {session.completedSets.length > 0 ? (
                      <>
                        <ol className="performance-set-list">
                          {session.completedSets.map((set) => <li key={set.id}><span><Check aria-hidden="true" /> Set {set.setNumber}</span><strong>{formatKg(set.weightKg)} × {set.reps} reps</strong></li>)}
                        </ol>
                        <p className="performance-session__volume">Exercise volume <strong>{formatKg(session.volumeKg)}</strong></p>
                      </>
                    ) : <p className="performance-session__incomplete-note">No valid completed sets were recorded for this exercise.</p>}
                    {session.incompleteSets.length > 0 && (
                      <div className="performance-session__incomplete"><p>Incomplete sets</p><ul>{session.incompleteSets.map((set) => <li key={set.id}><CircleDashed aria-hidden="true" /> Set {set.setNumber}: {set.weightKg === null ? 'weight blank' : `${set.weightKg} kg`} · {set.reps === null ? 'reps blank' : `${set.reps} reps`}</li>)}</ul></div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  )
}

export default ExercisePerformancePage
