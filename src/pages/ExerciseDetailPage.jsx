import { ArrowLeft, ArrowRight, ChartNoAxesCombined } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import ExerciseImage from '../components/common/ExerciseImage.jsx'
import { getExerciseById, getEquipmentLabel, getExerciseTypeLabel, getMuscleLabel, getTrackingTypeLabel } from '../utils/exercises.js'
import '../styles/exercises.css'

function ExerciseDetailPage() {
  const { exerciseId } = useParams()
  const location = useLocation()
  const exercise = getExerciseById(exerciseId)
  const backToLibrary = `/exercises${location.search}`

  if (!exercise) {
    return (
      <div className="exercise-detail exercise-detail--not-found">
        <Link className="exercise-back-link" to={backToLibrary}>
          <ArrowLeft aria-hidden="true" />
          <span>Back to exercises</span>
        </Link>
        <div className="exercise-empty-state exercise-detail__not-found-state">
          <p className="page__eyebrow">EXERCISE</p>
          <h1>Exercise not found.</h1>
          <p>This movement isn&apos;t in the library.</p>
          <Link className="exercise-empty-state__clear" to="/exercises">Browse exercises</Link>
        </div>
      </div>
    )
  }

  const details = [
    { label: 'Primary muscle', value: getMuscleLabel(exercise.primaryMuscle) },
    {
      label: 'Secondary muscles',
      value: exercise.secondaryMuscles.length
        ? exercise.secondaryMuscles.map(getMuscleLabel).join(', ')
        : 'None listed',
    },
    { label: 'Equipment', value: getEquipmentLabel(exercise.equipment) },
    { label: 'Exercise type', value: getExerciseTypeLabel(exercise.type) },
    { label: 'Tracking', value: getTrackingTypeLabel(exercise.trackingType) },
  ]

  return (
    <article className="exercise-detail">
      <Link className="exercise-back-link" to={backToLibrary}>
        <ArrowLeft aria-hidden="true" />
        <span>Back to exercises</span>
      </Link>
      <header className="exercise-detail__header">
        <p className="page__eyebrow">EXERCISE</p>
        <h1>{exercise.name}</h1>
      </header>
      <div className="exercise-detail__content">
        <ExerciseImage className="exercise-detail__image" exercise={exercise} fit="contain" loading="eager" />
        <section className="exercise-detail__facts" aria-labelledby="exercise-details-heading">
          <h2 id="exercise-details-heading">Details</h2>
          <dl>
            {details.map(({ label, value }) => (
              <div className="exercise-detail__fact" key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <Link className="exercise-performance-link" to={`/exercises/${exercise.id}/performance`}>
        <span className="exercise-performance-link__icon"><ChartNoAxesCombined aria-hidden="true" /></span>
        <span><strong>View performance</strong><small>Review your completed sets and exercise history</small></span>
        <ArrowRight className="exercise-performance-link__arrow" aria-hidden="true" />
      </Link>
    </article>
  )
}

export default ExerciseDetailPage
