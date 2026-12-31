import { Dumbbell, MoveRight } from 'lucide-react'
import { Link } from 'react-router-dom'

function TodayWorkoutCard({ workout = null, activeWorkout = null, completedToday = 0, onStart }) {
  const isRestDay = Boolean(workout?.isRestDay)
  const isConfigured = Boolean(workout && !isRestDay && (workout.title.trim() || workout.exercises.length))
  const exerciseCount = workout?.exercises.length ?? 0
  const plannedSets = (workout?.exercises ?? []).reduce((total, item) => total + item.plannedSets, 0)
  const dayLink = workout?.dayId ? `/routine/${workout.dayId}` : '/routine'

  return (
    <section className="today-card" aria-labelledby="today-card-heading">
      <div className="today-card__copy">
        <p className="dashboard-eyebrow">TODAY&apos;S TRAINING</p>
        <h2 id="today-card-heading">
          {activeWorkout ? activeWorkout.title : isRestDay ? 'Rest day' : isConfigured ? workout.title.trim() || 'Training day' : 'No workout scheduled.'}
        </h2>

        {activeWorkout ? (
          <p className="today-card__description">An unfinished workout is ready to resume.</p>
        ) : isRestDay ? (
          <p className="today-card__description">Recovery day. Your weekly plan is ready when you are.</p>
        ) : isConfigured ? (
          <p className="today-card__description">
            {exerciseCount} {exerciseCount === 1 ? 'exercise' : 'exercises'}
            {' · '}{plannedSets} planned {plannedSets === 1 ? 'set' : 'sets'}
          </p>
        ) : (
          <p className="today-card__description">Build your weekly routine to get started.</p>
        )}

        <div className="today-card__actions">
          {activeWorkout ? (
            <button className="today-card__action" type="button" onClick={onStart}>Resume workout <MoveRight aria-hidden="true" /></button>
          ) : isConfigured ? (
            <button className="today-card__action" type="button" onClick={onStart}>Start workout <MoveRight aria-hidden="true" /></button>
          ) : (
            <Link className="today-card__action" to={dayLink}>
              {isRestDay ? 'Edit today’s plan' : 'Set up today'} <MoveRight aria-hidden="true" />
            </Link>
          )}
          <Link className="today-card__secondary-action" to="/routine">View weekly routine</Link>
        </div>
        {!activeWorkout && completedToday > 0 && <p className="today-card__completed">{completedToday} workout{completedToday === 1 ? '' : 's'} completed today</p>}
      </div>
      <div className="today-card__icon" aria-hidden="true">
        <Dumbbell />
      </div>
    </section>
  )
}

export default TodayWorkoutCard
