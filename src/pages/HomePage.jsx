import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RecentActivity from '../components/dashboard/RecentActivity.jsx'
import TodayWorkoutCard from '../components/dashboard/TodayWorkoutCard.jsx'
import WeekStrip from '../components/dashboard/WeekStrip.jsx'
import WeeklySummary from '../components/dashboard/WeeklySummary.jsx'
import RecentRecordPreview from '../components/dashboard/RecentRecordPreview.jsx'
import BodyProgressPreview from '../components/dashboard/BodyProgressPreview.jsx'
import ConsistencyPreview from '../components/dashboard/ConsistencyPreview.jsx'
import { dashboardData } from '../data/dashboardData.js'
import { formatDashboardDate, getLocalDateKey } from '../utils/dates.js'
import { getRoutineDayForDate, loadWeeklyRoutine } from '../utils/routine.js'
import { loadActiveWorkout, loadWorkoutHistory, startWorkoutSession } from '../utils/workouts.js'
import { getLatestBrokenRecordEvent, getPersonalRecordData } from '../utils/personalRecords.js'

function HomePage() {
  const navigate = useNavigate()
  const [today] = useState(() => new Date())
  const [routine] = useState(() => loadWeeklyRoutine())
  const [activeWorkout] = useState(() => loadActiveWorkout())
  const [history] = useState(loadWorkoutHistory)
  const recordData = useMemo(() => getPersonalRecordData(history), [history])
  const latestBrokenRecord = getLatestBrokenRecordEvent(recordData)
  const [workoutError, setWorkoutError] = useState('')
  const todayKey = getLocalDateKey(today)
  const completedToday = history.filter((session) => getLocalDateKey(new Date(session.finishedAt)) === todayKey).length
  const todayWorkout = getRoutineDayForDate(today, routine)

  function startTodayWorkout() {
    if (activeWorkout) {
      navigate('/workout/active')
      return
    }
    const result = startWorkoutSession(todayWorkout)
    if (!result.ok) {
      setWorkoutError('The workout could not be started on this device. Check storage availability and try again.')
      return
    }
    navigate('/workout/active')
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p className="page__eyebrow">TRAINING</p>
          <h1>Overview</h1>
          <p className="page__description">Your training at a glance.</p>
        </div>
        <p className="dashboard-header__date"><time dateTime={getLocalDateKey(today)}>{formatDashboardDate(today)}</time></p>
      </header>

      <div className="dashboard-layout">
        <div className="dashboard-layout__primary">
          <WeekStrip date={today} completedDates={dashboardData.completedWorkoutDates} />
          <TodayWorkoutCard workout={todayWorkout ?? dashboardData.todayWorkout} activeWorkout={activeWorkout} completedToday={completedToday} onStart={startTodayWorkout} />
          {workoutError && <p className="workout-error" role="alert">{workoutError}</p>}
        </div>
        <div className="dashboard-layout__secondary">
          <WeeklySummary
            completedWorkouts={dashboardData.completedWorkouts}
            completedSets={dashboardData.completedSets}
            totalVolume={dashboardData.totalVolume}
          />
          <RecentRecordPreview event={latestBrokenRecord} />
          <BodyProgressPreview />
          <ConsistencyPreview />
          <RecentActivity activities={dashboardData.recentActivity} />
        </div>
      </div>
    </div>
  )
}

export default HomePage
