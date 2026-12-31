import { useMemo, useState } from 'react'
import { ArrowLeft, BarChart3, Dumbbell, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { readWorkoutHistory } from '../utils/workoutHistory.js'
import { getWorkoutInsights } from '../utils/workoutInsights.js'
import '../styles/finalFeatures.css'

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function WorkoutInsightsPage() {
  const [history] = useState(readWorkoutHistory)
  const [today] = useState(() => new Date())
  const insights = useMemo(() => getWorkoutInsights(history, today), [history, today])
  const volumeChange = insights.volumeDifferencePercent
  const metrics = [
    ['This week', insights.currentWeekWorkouts],
    ['Last 30 days', insights.last30DayWorkouts],
    ['Active training days', insights.activeDays],
    ['Workouts / active week', insights.averageWorkoutsPerActiveWeek.toFixed(1)],
    ['Current week streak', `${insights.currentStreak} weeks`],
    ['Longest week streak', `${insights.longestStreak} weeks`],
  ]
  const maxWeekday = Math.max(1, ...insights.weekdayCounts)
  return (
    <div className="final-feature-page">
      <header className="page__header"><Link className="final-feature-back" to="/progress"><ArrowLeft aria-hidden="true" /> Progress</Link><p className="page__eyebrow">TRAINING DATA</p><h1>Workout insights</h1><p className="page__description">Straightforward summaries from completed sessions.</p></header>
      <section className="final-feature-stat-grid" aria-label="Training frequency">{metrics.map(([label, value]) => <div className="final-feature-stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}</section>
      <section className="final-feature-panel"><div className="final-feature-panel__heading"><div><p className="page__eyebrow">EXTERNAL LOAD</p><h2>Training volume</h2></div><BarChart3 aria-hidden="true" /></div><dl className="final-feature-inline-stats"><div><dt>This week</dt><dd>{new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(insights.currentWeekVolumeKg)} kg</dd></div><div><dt>Previous week</dt><dd>{new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(insights.previousWeekVolumeKg)} kg</dd></div></dl><p className="final-feature-muted">{volumeChange === null ? 'Percentage change is unavailable when the previous week has no recorded external-load volume.' : `${volumeChange > 0 ? '+' : ''}${volumeChange.toFixed(1)}% compared with last week.`} Bodyweight-only sets are excluded.</p></section>
      <section className="final-feature-panel"><div className="final-feature-panel__heading"><div><p className="page__eyebrow">DISTRIBUTION</p><h2>Workouts by weekday</h2></div><BarChart3 aria-hidden="true" /></div><div className="insight-weekday-chart" role="img" aria-label={weekdays.map((day, index) => `${day}: ${insights.weekdayCounts[index]} ${insights.weekdayCounts[index] === 1 ? 'workout' : 'workouts'}`).join(', ')}>{weekdays.map((day, index) => <div className="insight-weekday-chart__item" key={day}><span>{insights.weekdayCounts[index]}</span><div><i style={{ height: `${insights.weekdayCounts[index] ? Math.max(4, (insights.weekdayCounts[index] / maxWeekday) * 100) : 0}%` }} /></div><strong>{day}</strong></div>)}</div><p className="final-feature-muted">Bars show completed workout sessions per local weekday, not planned routine days.</p></section>
      <section className="final-feature-panel"><div className="final-feature-panel__heading"><div><p className="page__eyebrow">EXERCISE CONSISTENCY</p><h2>Frequently completed</h2></div><Dumbbell aria-hidden="true" /></div>{insights.exerciseFrequency.length ? <ol className="insight-exercise-list">{insights.exerciseFrequency.slice(0, 3).map((item) => <li key={item.exerciseId}><Link to={`/exercises/${item.exerciseId}/performance`}>{item.name}</Link><span>{item.count} {item.count === 1 ? 'session' : 'sessions'}</span></li>)}</ol> : <p className="final-feature-muted">No valid completed exercise sets are available yet.</p>}<Link className="final-feature-text-link" to="/exercises">Browse exercise performance <TrendingUp aria-hidden="true" /></Link></section>
      <section className="final-feature-panel"><p className="page__eyebrow">FROM YOUR HISTORY</p><ul className="insight-message-list">{insights.messages.map((message) => <li key={message}>{message}</li>)}</ul><p className="final-feature-muted">Average workouts per active week uses all available completed history from {insights.availablePeriodStart ?? 'your first workout'}; inactive weeks are excluded from the denominator.</p></section>
    </div>
  )
}

export default WorkoutInsightsPage
