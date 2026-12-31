import { ArrowUpRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getWorkoutProgress, getWorkoutVolume } from '../../utils/workouts.js'
import { formatWorkoutDate, formatWorkoutDuration } from '../../utils/workoutHistory.js'

function formatVolume(value) {
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)} kg`
}

function WorkoutHistoryCard({ session }) {
  const progress = getWorkoutProgress(session)
  const volume = getWorkoutVolume(session)

  return (
    <li className="history-list__item">
      <Link className="history-card" to={`/workout/summary/${session.id}`}>
        <span className="history-card__copy">
          <span className="history-card__date">{formatWorkoutDate(session)}</span>
          <span className="history-card__title">{session.title}</span>
          <span className="history-card__metrics">
            {formatWorkoutDuration(session.durationSeconds)}
            <span aria-hidden="true">·</span>
            {session.exercises.length} {session.exercises.length === 1 ? 'exercise' : 'exercises'}
            <span aria-hidden="true">·</span>
            {progress.completedSets}/{progress.totalSets} sets
          </span>
          <span className="history-card__volume">{formatVolume(volume)} training volume</span>
        </span>
        <span className="history-card__completion" aria-label={`${progress.percent}% set completion`}>
          <Check aria-hidden="true" /> {progress.percent}%
        </span>
        <ArrowUpRight className="history-card__arrow" aria-hidden="true" />
      </Link>
    </li>
  )
}

export default WorkoutHistoryCard
