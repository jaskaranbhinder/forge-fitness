import { CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import { readWorkoutHistory } from '../../utils/workoutHistory.js'
import { getCalendarConsistency } from '../../utils/workoutCalendar.js'

function ConsistencyPreview() {
  const consistency = getCalendarConsistency(readWorkoutHistory())
  return <section className="consistency-preview" aria-label="Workout consistency"><div className="consistency-preview__icon"><CalendarDays aria-hidden="true" /></div><div><p className="page__eyebrow">CONSISTENCY</p><strong>{consistency.currentWeekWorkouts} this week</strong><span>{consistency.currentStreak ? `${consistency.currentStreak} active-week streak` : 'No current active-week streak'}</span></div><Link aria-label="View workout calendar and consistency" to="/workout-calendar">Calendar</Link></section>
}

export default ConsistencyPreview
