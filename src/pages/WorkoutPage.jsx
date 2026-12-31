import { ArrowRight, Dumbbell } from 'lucide-react'
import { Link } from 'react-router-dom'
import { exerciseDatabase } from '../data/exercises.js'
import '../styles/exercises.css'

function WorkoutPage() {
  return (
    <div className="page">
      <header className="page__header">
        <p className="page__eyebrow">TRAINING</p>
        <h1>Workout</h1>
        <p className="page__description">Track today&apos;s training.</p>
      </header>
      <section className="workout-library" aria-labelledby="workout-library-heading">
        <p className="page__eyebrow">EXERCISE LIBRARY</p>
        <Link className="workout-library__link" to="/exercises">
          <span className="workout-library__icon" aria-hidden="true"><Dumbbell /></span>
          <span className="workout-library__copy">
            <h2 className="workout-library__title" id="workout-library-heading">Browse exercises</h2>
            <span className="workout-library__description">Explore {exerciseDatabase.length} movements.</span>
          </span>
          <ArrowRight className="workout-library__arrow" aria-hidden="true" />
        </Link>
      </section>
    </div>
  )
}

export default WorkoutPage
