import { useEffect, useState } from 'react'

function formatElapsed(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60
  return hours ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}` : `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function WorkoutTimer({ startedAt }) {
  const [now, setNow] = useState(0)

  useEffect(() => {
    const initialUpdate = window.setTimeout(() => setNow(Date.now()), 0)
    const interval = window.setInterval(() => setNow(Date.now()), 1000)
    return () => {
      window.clearTimeout(initialUpdate)
      window.clearInterval(interval)
    }
  }, [])

  const startTime = Date.parse(startedAt)
  const elapsedSeconds = Number.isFinite(startTime) ? Math.max(0, Math.floor((now - startTime) / 1000)) : 0
  return <time className="active-workout__timer" aria-label={`Workout duration ${formatElapsed(elapsedSeconds)}`}>{formatElapsed(elapsedSeconds)}</time>
}

export default WorkoutTimer
