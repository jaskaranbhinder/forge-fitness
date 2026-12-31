import { ArrowRight, CalendarDays, Check, Moon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { routineDays } from '../data/routineDays.js'
import { getTotalPlannedSets, loadWeeklyRoutine } from '../utils/routine.js'
import '../styles/routine.css'

function RoutinePage() {
  const routine = loadWeeklyRoutine()

  return (
    <div className="routine-page">
      <header className="page__header routine-page__header">
        <p className="page__eyebrow">WEEKLY PLAN</p>
        <h1>Routine</h1>
        <p className="page__description">Set up your training week, one day at a time.</p>
      </header>

      <section className="routine-overview" aria-labelledby="routine-overview-heading">
        <div className="routine-section-heading">
          <div>
            <p className="page__eyebrow">MONDAY — SUNDAY</p>
            <h2 id="routine-overview-heading">Your week</h2>
          </div>
          <CalendarDays aria-hidden="true" />
        </div>

        <div className="routine-day-grid">
          {routineDays.map(({ id, name, shortName }) => {
            const day = routine.days.find((item) => item.dayId === id)
            const exerciseCount = day?.exercises.length ?? 0
            const plannedSets = getTotalPlannedSets(day)
            const isConfigured = Boolean(day?.title.trim() || exerciseCount || day?.isRestDay)

            return (
              <article className={`routine-day-card${day?.isRestDay ? ' is-rest-day' : ''}`} key={id}>
                <div className="routine-day-card__top">
                  <p className="routine-day-card__name"><span>{name}</span><span aria-hidden="true">{shortName}</span></p>
                  {day?.isRestDay && <span className="routine-day-card__rest"><Moon aria-hidden="true" /> Rest</span>}
                </div>
                <h3>{day?.isRestDay ? 'Rest day' : day?.title.trim() || 'No workout planned'}</h3>
                <p className="routine-day-card__summary">
                  {day?.isRestDay
                    ? 'Recovery'
                    : `${exerciseCount} ${exerciseCount === 1 ? 'exercise' : 'exercises'} · ${plannedSets} planned ${plannedSets === 1 ? 'set' : 'sets'}`}
                </p>
                <Link className="routine-day-card__action" to={`/routine/${id}`} aria-label={`${isConfigured ? 'Edit' : 'Configure'} ${name}`}>
                  {isConfigured ? 'Edit day' : 'Configure day'}
                  <ArrowRight aria-hidden="true" />
                </Link>
                {day?.isRestDay && <span className="routine-day-card__check"><Check aria-hidden="true" /> Saved as rest</span>}
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default RoutinePage
