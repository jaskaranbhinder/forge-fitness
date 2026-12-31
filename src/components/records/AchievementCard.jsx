import { Award, CalendarDays, Dumbbell, Flame, LockKeyhole, Medal, Trophy } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatWorkoutDate } from '../../utils/workoutHistory.js'

const icons = { Award, CalendarDays, Dumbbell, Flame, Medal, Trophy }

function AchievementCard({ achievement }) {
  const Icon = icons[achievement.icon] ?? Award
  return (
    <article className={`achievement-card${achievement.unlocked ? ' is-unlocked' : ' is-locked'}`}>
      <div className="achievement-card__icon">{achievement.unlocked ? <Icon aria-hidden="true" /> : <LockKeyhole aria-hidden="true" />}</div>
      <div className="achievement-card__content">
        <p className="achievement-card__status">{achievement.unlocked ? 'Unlocked' : 'Locked'} <span>{achievement.category}</span></p>
        <h3>{achievement.title}</h3>
        <p className="achievement-card__description">{achievement.description}</p>
        <p className="achievement-card__progress-text">{achievement.detail}</p>
        <div className="achievement-card__progress" role="progressbar" aria-label={`${achievement.title} progress`} aria-valuemin="0" aria-valuemax={achievement.threshold} aria-valuenow={Math.min(achievement.progress, achievement.threshold)}>
          <span style={{ width: `${achievement.progressPercent}%` }} />
        </div>
        {achievement.unlockedAt && <p className="achievement-card__date">Unlocked {formatWorkoutDate({ finishedAt: achievement.unlockedAt }, { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
        {achievement.unlocked && achievement.supportingSessionId && <Link className="achievement-card__source" to={`/workout/summary/${achievement.supportingSessionId}`}>View milestone workout</Link>}
      </div>
    </article>
  )
}

export default AchievementCard
