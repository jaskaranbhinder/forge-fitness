import { ArrowRight, Award, Ruler } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import TrainingCalendar from '../components/history/TrainingCalendar.jsx'
import WorkoutHistoryCard from '../components/history/WorkoutHistoryCard.jsx'
import ProgressToolsLinks from '../components/common/ProgressToolsLinks.jsx'
import { getLocalDateKey } from '../utils/dates.js'
import { filterWorkoutHistory, getWorkoutHistoryStats, readWorkoutHistory } from '../utils/workoutHistory.js'
import '../styles/history.css'

const periods = [
  { id: 'this-week', label: 'This week' },
  { id: 'this-month', label: 'This month' },
  { id: 'all', label: 'All time' },
]

function formatVolume(value) {
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)} kg`
}

function formatDuration(seconds) {
  const totalMinutes = Math.floor(seconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return hours ? `${hours}h ${String(minutes).padStart(2, '0')}m` : `${totalMinutes} min`
}

function ProgressPage() {
  const [history] = useState(readWorkoutHistory)
  const [period, setPeriod] = useState('this-week')
  const [today] = useState(() => new Date())
  const [month, setMonth] = useState(() => ({ year: today.getFullYear(), month: today.getMonth() }))
  const [selectedDate, setSelectedDate] = useState(() => getLocalDateKey(today))
  const periodSessions = useMemo(() => filterWorkoutHistory(history, { period }), [history, period])
  const stats = useMemo(() => getWorkoutHistoryStats(periodSessions), [periodSessions])
  const recent = history.slice(0, 4)

  const metricCards = [
    { label: 'Workouts', value: stats.workoutCount },
    { label: 'Training days', value: stats.trainingDayCount },
    { label: 'Completed sets', value: stats.completedSets },
    { label: 'Training volume', value: formatVolume(stats.totalVolume) },
    { label: 'Duration', value: formatDuration(stats.totalDurationSeconds) },
    { label: 'Completion', value: `${Math.round(stats.completionRate)}%` },
  ]

  return (
    <div className="progress-page">
      <header className="page__header progress-page__header">
        <p className="page__eyebrow">BODY &amp; PERFORMANCE</p>
        <h1>Progress</h1>
        <p className="page__description">See how far you&apos;ve come.</p>
        <Link className="records-overview-link" to="/records"><Award aria-hidden="true" /> Personal records &amp; achievements <ArrowRight aria-hidden="true" /></Link>
        <Link className="records-overview-link body-progress-overview-link" to="/body-progress"><Ruler aria-hidden="true" /> Body progress &amp; measurements <ArrowRight aria-hidden="true" /></Link>
      </header>

      <ProgressToolsLinks />

      {history.length ? (
        <>
          <section className="progress-overview" aria-labelledby="progress-overview-heading">
            <div className="progress-section-heading">
              <div><p className="page__eyebrow">TRAINING OVERVIEW</p><h2 id="progress-overview-heading">Your training</h2></div>
              <div className="progress-periods" role="group" aria-label="Statistics period">
                {periods.map(({ id, label }) => (
                  <button aria-pressed={period === id} className={period === id ? 'is-selected' : ''} key={id} onClick={() => setPeriod(id)} type="button">{label}</button>
                ))}
              </div>
            </div>
            <dl className="progress-stat-grid">
              {metricCards.map(({ label, value }) => (
                <div className="progress-stat-card" key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </section>

          <div className="progress-content-grid">
            <section className="progress-recent" aria-labelledby="progress-recent-heading">
              <div className="progress-section-heading">
                <div><p className="page__eyebrow">RECENT SESSIONS</p><h2 id="progress-recent-heading">Recent workouts</h2></div>
                <Link className="progress-section-link" to="/progress/history">All history <ArrowRight aria-hidden="true" /></Link>
              </div>
              <ol className="history-list">
                {recent.map((session) => <WorkoutHistoryCard key={session.id} session={session} />)}
              </ol>
              <Link className="progress-history-link" to="/progress/history">View full workout history <ArrowRight aria-hidden="true" /></Link>
            </section>

            <TrainingCalendar
              month={month}
              onDateSelect={setSelectedDate}
              onMonthChange={(nextMonth) => { setMonth(nextMonth); setSelectedDate(null) }}
              selectedDate={selectedDate}
              sessions={history}
              today={today}
            />
          </div>
        </>
      ) : (
        <section className="progress-empty">
          <p className="page__eyebrow">TRAINING OVERVIEW</p>
          <h2>Your training record starts here.</h2>
          <p>Finish a workout to see completed sets, training volume, and your training days.</p>
          <div><Link to="/routine">Configure routine</Link><Link to="/">Go to Home</Link></div>
        </section>
      )}

      {history.length === 0 && (
        <TrainingCalendar
          month={month}
          onDateSelect={setSelectedDate}
          onMonthChange={(nextMonth) => { setMonth(nextMonth); setSelectedDate(null) }}
          selectedDate={selectedDate}
          sessions={history}
          today={today}
        />
      )}
    </div>
  )
}

export default ProgressPage
