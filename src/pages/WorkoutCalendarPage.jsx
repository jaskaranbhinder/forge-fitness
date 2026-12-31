import { useMemo, useState } from 'react'
import { ArrowLeft, CalendarDays } from 'lucide-react'
import { Link } from 'react-router-dom'
import TrainingCalendar from '../components/history/TrainingCalendar.jsx'
import { getLocalDateKey } from '../utils/dates.js'
import { readWorkoutHistory } from '../utils/workoutHistory.js'
import { getCalendarConsistency } from '../utils/workoutCalendar.js'
import '../styles/history.css'
import '../styles/finalFeatures.css'

function WorkoutCalendarPage() {
  const [history] = useState(readWorkoutHistory)
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }))
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey(today))
  const consistency = useMemo(() => getCalendarConsistency(history, today), [history, today])
  const monthKey = `${month.year}-${String(month.month + 1).padStart(2, '0')}`
  const monthSessions = history.filter((session) => getLocalDateKey(new Date(session.finishedAt)).startsWith(monthKey))
  const monthDays = new Set(monthSessions.map((session) => getLocalDateKey(new Date(session.finishedAt))))
  const summary = [
    ['This week', consistency.currentWeekWorkouts],
    ['This month', monthSessions.length],
    ['Active days this month', monthDays.size],
    ['Current week streak', `${consistency.currentStreak} ${consistency.currentStreak === 1 ? 'week' : 'weeks'}`],
    ['Longest week streak', `${consistency.longestStreak} ${consistency.longestStreak === 1 ? 'week' : 'weeks'}`],
  ]
  return (
    <div className="calendar-page">
      <header className="page__header calendar-page__header"><Link className="final-feature-back" to="/progress"><ArrowLeft aria-hidden="true" /> Progress</Link><p className="page__eyebrow">CONSISTENCY</p><h1>Workout calendar</h1><p className="page__description">Completed training days, grouped by your local calendar.</p></header>
      <section className="final-feature-stat-grid" aria-label="Training consistency summary">{summary.map(([label, value]) => <div className="final-feature-stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
      <TrainingCalendar month={month} onDateSelect={setSelectedDate} onMonthChange={(nextMonth) => { setMonth(nextMonth); setSelectedDate(null) }} selectedDate={selectedDate} sessions={history} today={today} />
      {!history.length && <section className="final-feature-empty"><CalendarDays aria-hidden="true" /><h2>No completed workouts yet.</h2><p>Finish a workout and its date will appear on this calendar.</p><Link to="/routine">Configure a routine</Link></section>}
    </div>
  )
}

export default WorkoutCalendarPage
