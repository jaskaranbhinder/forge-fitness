import { useMemo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatWorkoutDuration, getCalendarCells, groupWorkoutsByLocalDate, shiftCalendarMonth } from '../../utils/workoutHistory.js'
import { getWorkoutProgress } from '../../utils/workouts.js'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function TrainingCalendar({ month, sessions, selectedDate, today, onMonthChange, onDateSelect }) {
  const cells = useMemo(() => getCalendarCells(month.year, month.month, sessions, today), [month, sessions, today])
  const grouped = useMemo(() => groupWorkoutsByLocalDate(sessions), [sessions])
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(month.year, month.month, 1))
  const selectedSessions = selectedDate ? grouped.get(selectedDate) ?? [] : []

  function moveMonth(offset) {
    onMonthChange(shiftCalendarMonth(month, offset))
  }

  return (
    <section className="training-calendar" aria-labelledby="training-calendar-heading">
      <div className="training-calendar__header">
        <div>
          <p className="page__eyebrow">TRAINING DAYS</p>
          <h2 id="training-calendar-heading">Calendar</h2>
        </div>
        <div className="training-calendar__month-control">
          <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft aria-hidden="true" /></button>
          <strong aria-live="polite">{monthLabel}</strong>
          <button type="button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>

      <div className="training-calendar__grid" role="group" aria-label={`${monthLabel} training calendar`}>
        {weekdays.map((day) => <span className="training-calendar__weekday" key={day}>{day}</span>)}
        {cells.map((cell, index) => {
          if (!cell) return <span className="training-calendar__blank" aria-hidden="true" key={`blank-${index}`} />
          const dateLabel = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(month.year, month.month, cell.dayNumber))
          const countLabel = cell.workoutCount ? `, ${cell.workoutCount} completed ${cell.workoutCount === 1 ? 'workout' : 'workouts'}` : ', no completed workouts'
          return (
            <button
              aria-current={cell.isToday ? 'date' : undefined}
              aria-pressed={selectedDate === cell.dateKey}
              aria-label={`${dateLabel}${countLabel}${cell.isToday ? ', today' : ''}`}
              className={`training-calendar__day${cell.workoutCount ? ' has-workout' : ''}${cell.isToday ? ' is-today' : ''}${selectedDate === cell.dateKey ? ' is-selected' : ''}`}
              key={cell.dateKey}
              onClick={() => onDateSelect(cell.dateKey)}
              type="button"
            >
              <span>{cell.dayNumber}</span>
              {cell.workoutCount > 0 && <small>{cell.workoutCount}</small>}
            </button>
          )
        })}
      </div>

      <div className="training-calendar__selection" aria-live="polite">
        {selectedDate ? (
          <>
            <h3>{new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(month.year, month.month, Number(selectedDate.slice(-2))))}</h3>
            {selectedSessions.length ? (
              <ul className="training-calendar__session-list">
                {selectedSessions.map((session) => (
                  <li key={session.id}><Link to={`/workout/summary/${session.id}`}><span className="training-calendar__session-copy"><strong>{session.title}</strong><small>{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(session.finishedAt))} · {session.exercises.length} {session.exercises.length === 1 ? 'exercise' : 'exercises'} · {getWorkoutProgress(session).completedSets} completed sets</small></span><span>{formatWorkoutDuration(session.durationSeconds)}</span></Link></li>
                ))}
              </ul>
            ) : <p>No completed workouts on this date.</p>}
          </>
        ) : <p>Select a date to review completed workouts.</p>}
      </div>
    </section>
  )
}

export default TrainingCalendar
