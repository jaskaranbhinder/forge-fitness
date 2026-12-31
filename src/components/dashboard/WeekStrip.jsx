import { getLocalDateKey, getWeekDates } from '../../utils/dates.js'

function WeekStrip({ date, completedDates = [] }) {
  const weekDates = getWeekDates(date)
  const todayKey = getLocalDateKey(date)
  const completedDateKeys = new Set(completedDates.map(getLocalDateKey))

  return (
    <section className="dashboard-section week-section" aria-label="This week">
      <ol className="week-strip">
        {weekDates.map((weekDate) => {
          const dateKey = getLocalDateKey(weekDate)
          const isToday = dateKey === todayKey
          const isCompleted = completedDateKeys.has(dateKey)
          const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(weekDate)

          return (
            <li
              className={`week-strip__day${isToday ? ' is-today' : ''}${isCompleted ? ' is-completed' : ''}`}
              key={dateKey}
              aria-current={isToday ? 'date' : undefined}
              aria-label={`${new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(weekDate)}${isToday ? ', today' : ''}${isCompleted ? ', workout completed' : ''}`}
            >
              <span className="week-strip__weekday" aria-hidden="true">{weekday}</span>
              <time className="week-strip__date" dateTime={dateKey}>{weekDate.getDate()}</time>
              {isToday && <span className="week-strip__today-label">Today</span>}
              {isCompleted && <span className="week-strip__completion-mark" aria-hidden="true" />}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default WeekStrip
