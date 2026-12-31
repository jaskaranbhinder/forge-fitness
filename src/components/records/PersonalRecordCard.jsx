import { ArrowUpRight, Award } from 'lucide-react'
import { Link } from 'react-router-dom'
import ExerciseImage from '../common/ExerciseImage.jsx'
import { getExerciseById } from '../../utils/exercises.js'
import { formatWorkoutDate } from '../../utils/workoutHistory.js'

function RecordMetric({ label, record, bodyweight = false }) {
  if (!record) return null
  const value = bodyweight
    ? `${record.value} reps at bodyweight`
    : label === 'Fixed-load repetition best'
      ? `${record.value} reps at ${record.loadKg} kg`
      : label === 'Exercise session volume'
        ? `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(record.value)} kg`
        : `${record.value} kg × ${record.repetitions} reps`

  return (
    <div className="record-metric">
      <div><dt>{label}</dt><dd>{value}</dd><small>{formatWorkoutDate({ finishedAt: record.finishedAt }, { day: 'numeric', month: 'short', year: 'numeric' })}</small></div>
      <Link aria-label={`Open workout for ${label} record`} to={`/workout/summary/${record.sessionId}`}><ArrowUpRight aria-hidden="true" /> Workout</Link>
    </div>
  )
}

function PersonalRecordCard({ record }) {
  const bodyweight = record.fixedLoadRepsAtHeaviestLoad?.loadKg === 0
    && !record.heaviestExternalLoad
  const recordCount = Number(Boolean(record.heaviestExternalLoad))
    + Number(Boolean(record.fixedLoadRepsAtHeaviestLoad))
    + Number(Boolean(record.exerciseSessionVolume))

  return (
    <article className="personal-record-card">
      <header className="personal-record-card__header">
        <ExerciseImage className="personal-record-card__image" exercise={getExerciseById(record.exerciseId)} />
        <div><p className="page__eyebrow">{recordCount} {recordCount === 1 ? 'RECORD' : 'RECORDS'}</p><h3><Link to={`/exercises/${record.exerciseId}/performance`}>{record.exerciseName}</Link></h3></div>
        <Award className="personal-record-card__icon" aria-hidden="true" />
      </header>
      <dl className="personal-record-card__metrics">
        <RecordMetric label="Heaviest external load" record={record.heaviestExternalLoad} />
        <RecordMetric label={bodyweight ? 'Bodyweight repetition best' : 'Fixed-load repetition best'} record={record.fixedLoadRepsAtHeaviestLoad} bodyweight={bodyweight} />
        <RecordMetric label="Exercise session volume" record={record.exerciseSessionVolume} />
      </dl>
      <Link className="personal-record-card__details" to={`/exercises/${record.exerciseId}/performance`}>Exercise performance <ArrowUpRight aria-hidden="true" /></Link>
    </article>
  )
}

export default PersonalRecordCard
