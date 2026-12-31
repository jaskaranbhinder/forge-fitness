import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getEquipmentLabel, getMuscleLabel, getTrackingTypeLabel } from '../../utils/exercises.js'
import ExerciseImage from '../common/ExerciseImage.jsx'

function ExerciseCard({ exercise, detailSearch = '' }) {
  return (
    <li className="exercise-card-list-item">
      <Link className="exercise-card" to={`/exercises/${exercise.id}${detailSearch}`}>
        <ExerciseImage className="exercise-card__image" exercise={exercise} />
        <span className="exercise-card__content">
          <h3 className="exercise-card__name">{exercise.name}</h3>
          <span className="exercise-card__meta">
            <span>{getMuscleLabel(exercise.primaryMuscle)}</span>
            <span aria-hidden="true">·</span>
            <span>{getEquipmentLabel(exercise.equipment)}</span>
          </span>
          <span className="exercise-card__tracking">
            Tracked by {getTrackingTypeLabel(exercise.trackingType)}
          </span>
        </span>
        <ChevronRight className="exercise-card__chevron" aria-hidden="true" />
      </Link>
    </li>
  )
}

export default ExerciseCard
