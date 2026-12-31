import { getPersonalRecordData } from './personalRecords.js'

export const achievementDefinitions = [
  { id: 'first_workout', title: 'First Rep', description: 'Complete your first workout.', category: 'workouts', threshold: 1, metric: 'workouts', icon: 'Dumbbell' },
  { id: 'five_workouts', title: 'Getting Started', description: 'Complete 5 workouts.', category: 'workouts', threshold: 5, metric: 'workouts', icon: 'Award' },
  { id: 'ten_workouts', title: 'Dedicated', description: 'Complete 10 workouts.', category: 'workouts', threshold: 10, metric: 'workouts', icon: 'Medal' },
  { id: 'twenty_five_workouts', title: 'Committed', description: 'Complete 25 workouts.', category: 'workouts', threshold: 25, metric: 'workouts', icon: 'Trophy' },
  { id: 'fifty_workouts', title: 'Forge Regular', description: 'Complete 50 workouts.', category: 'workouts', threshold: 50, metric: 'workouts', icon: 'Dumbbell' },
  { id: 'three_training_days_week', title: 'On Fire', description: 'Train on 3 distinct dates in one Monday–Sunday week.', category: 'consistency', threshold: 3, metric: 'training-days-week', icon: 'Flame' },
  { id: 'four_training_days_week', title: 'Consistency Pro', description: 'Train on 4 distinct dates in one Monday–Sunday week.', category: 'consistency', threshold: 4, metric: 'training-days-week', icon: 'CalendarDays' },
  { id: 'four_active_weeks', title: 'Four-Week Commitment', description: 'Complete at least one workout in 4 consecutive calendar weeks.', category: 'consistency', threshold: 4, metric: 'active-weeks', icon: 'CalendarDays' },
  { id: 'first_broken_record', title: 'Record Breaker', description: 'Strictly improve a comparable personal record.', category: 'records', threshold: 1, metric: 'broken-record-workouts', icon: 'Trophy' },
  { id: 'five_broken_record_workouts', title: 'Record Collector', description: 'Break a personal record in 5 distinct workouts.', category: 'records', threshold: 5, metric: 'broken-record-workouts', icon: 'Medal' },
  { id: 'ten_thousand_kg_volume', title: 'Volume Builder', description: 'Record 10,000 kg of completed external-load volume.', category: 'volume', threshold: 10000, metric: 'external-volume-kg', icon: 'Dumbbell' },
  { id: 'fifty_thousand_kg_volume', title: 'Heavy Work', description: 'Record 50,000 kg of completed external-load volume.', category: 'volume', threshold: 50000, metric: 'external-volume-kg', icon: 'Trophy' },
]

function validDateKey(key) {
  return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key)
}

function getWeekStartKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function calendarDayNumber(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000)
}

function getWeeklyData(sessions) {
  const weeks = new Map()
  for (const session of sessions) {
    if (!validDateKey(session.localDate)) continue
    const weekStart = getWeekStartKey(session.localDate)
    const week = weeks.get(weekStart) ?? { weekStart, dates: new Map(), sessions: [] }
    week.sessions.push(session)
    const daySessions = week.dates.get(session.localDate) ?? []
    daySessions.push(session)
    week.dates.set(session.localDate, daySessions)
    weeks.set(weekStart, week)
  }
  return [...weeks.values()].sort((left, right) => left.weekStart.localeCompare(right.weekStart))
}

function findWeekDayUnlock(weeks, threshold) {
  let bestProgress = 0
  let unlockedAt = null
  let supportingSessionId = null
  for (const week of weeks) {
    const dates = [...week.dates.entries()].sort(([left], [right]) => left.localeCompare(right))
    bestProgress = Math.max(bestProgress, dates.length)
    if (!unlockedAt && dates.length >= threshold) {
      const sessionsAtUnlockDate = dates[threshold - 1][1]
      const firstSession = sessionsAtUnlockDate.slice().sort((left, right) => Date.parse(left.finishedAt) - Date.parse(right.finishedAt) || left.sessionId.localeCompare(right.sessionId))[0]
      unlockedAt = firstSession.finishedAt
      supportingSessionId = firstSession.sessionId
    }
  }
  return { progress: bestProgress, unlockedAt, supportingSessionId }
}

function findActiveWeekStreak(weeks, threshold) {
  let bestProgress = 0
  let streak = 0
  let previousWeekDay = null
  let unlockedAt = null
  let supportingSessionId = null
  for (const week of weeks) {
    const weekDay = calendarDayNumber(week.weekStart)
    streak = previousWeekDay !== null && weekDay - previousWeekDay === 7 ? streak + 1 : 1
    previousWeekDay = weekDay
    bestProgress = Math.max(bestProgress, streak)
    if (!unlockedAt && streak >= threshold) {
      const firstSession = week.sessions.slice().sort((left, right) => Date.parse(left.finishedAt) - Date.parse(right.finishedAt) || left.sessionId.localeCompare(right.sessionId))[0]
      unlockedAt = firstSession?.finishedAt ?? null
      supportingSessionId = firstSession?.sessionId ?? null
    }
  }
  return { progress: bestProgress, unlockedAt, supportingSessionId }
}

function makeResult(definition, progress, unlockedAt, supportingSessionId, progressLabel) {
  const safeProgress = Number.isFinite(progress) ? Math.max(0, progress) : 0
  return {
    ...definition,
    progress: safeProgress,
    progressPercent: Math.min(100, Math.round((safeProgress / definition.threshold) * 100)),
    unlocked: safeProgress >= definition.threshold,
    unlockedAt: safeProgress >= definition.threshold ? unlockedAt : null,
    supportingSessionId: safeProgress >= definition.threshold ? supportingSessionId : null,
    progressLabel: `${Math.min(safeProgress, definition.threshold).toLocaleString()} / ${definition.threshold.toLocaleString()}`,
    detail: progressLabel,
  }
}

export function getAchievementResults(history, providedRecordData) {
  const recordData = providedRecordData ?? getPersonalRecordData(history)
  const sessions = recordData.eligibleSessions
  const weeks = getWeeklyData(sessions)
  const workoutResults = new Map()
  for (const definition of achievementDefinitions.filter((item) => item.metric === 'workouts')) {
    const count = sessions.length
    const supporting = count >= definition.threshold ? sessions[definition.threshold - 1] : null
    workoutResults.set(definition.id, makeResult(definition, count, supporting?.finishedAt ?? null, supporting?.sessionId ?? null, `${count} completed ${count === 1 ? 'workout' : 'workouts'}`))
  }

  const threeDay = findWeekDayUnlock(weeks, 3)
  const fourDay = findWeekDayUnlock(weeks, 4)
  const activeWeeks = findActiveWeekStreak(weeks, 4)
  const weekResults = new Map([
    ['three_training_days_week', threeDay],
    ['four_training_days_week', fourDay],
    ['four_active_weeks', activeWeeks],
  ])

  const brokenEvents = recordData.events.filter((event) => event.eventType === 'broken_record')
  const brokenBySession = new Map()
  for (const event of brokenEvents) {
    const current = brokenBySession.get(event.sessionId)
    if (!current || Date.parse(event.finishedAt) < Date.parse(current.finishedAt)
      || (event.finishedAt === current.finishedAt && event.id.localeCompare(current.id) < 0)) brokenBySession.set(event.sessionId, event)
  }
  const brokenWorkouts = [...brokenBySession.values()].sort((left, right) => Date.parse(left.finishedAt) - Date.parse(right.finishedAt) || left.sessionId.localeCompare(right.sessionId))
  const brokenResults = new Map()
  for (const definition of achievementDefinitions.filter((item) => item.metric === 'broken-record-workouts')) {
    const count = definition.id === 'first_broken_record' ? Math.min(1, brokenWorkouts.length) : brokenWorkouts.length
    const supporting = brokenWorkouts[definition.threshold - 1]
    brokenResults.set(definition.id, makeResult(definition, count, supporting?.finishedAt ?? null, supporting?.sessionId ?? null, `${brokenWorkouts.length} distinct workouts with a broken record`))
  }

  const volumeMilestones = new Map()
  let cumulativeVolume = 0
  for (const session of sessions) {
    cumulativeVolume += session.externalVolumeKg
    for (const threshold of [10000, 50000]) {
      if (!volumeMilestones.has(threshold) && cumulativeVolume >= threshold) {
        volumeMilestones.set(threshold, { sessionId: session.sessionId, finishedAt: session.finishedAt })
      }
    }
  }

  const results = achievementDefinitions.map((definition) => {
    if (definition.metric === 'workouts') return workoutResults.get(definition.id)
    if (definition.metric === 'training-days-week' || definition.metric === 'active-weeks') {
      const result = weekResults.get(definition.id)
      return makeResult(definition, result.progress, result.unlockedAt, result.supportingSessionId,
        definition.metric === 'training-days-week' ? `Best week: ${result.progress} / ${definition.threshold} training days` : `Longest run: ${result.progress} / ${definition.threshold} active weeks`)
    }
    if (definition.metric === 'broken-record-workouts') {
      const result = brokenResults.get(definition.id)
      return makeResult(definition, result.progress, result.unlockedAt, result.supportingSessionId, result.detail)
    }
    const milestone = volumeMilestones.get(definition.threshold)
    return makeResult(definition, recordData.totalExternalVolumeKg, milestone?.finishedAt ?? null, milestone?.sessionId ?? null,
      `${Math.floor(recordData.totalExternalVolumeKg).toLocaleString()} kg completed external-load volume`)
  })

  return {
    achievements: results,
    unlockedCount: results.filter((item) => item.unlocked).length,
    totalCount: results.length,
    bestTrainingDaysInWeek: Math.max(0, ...weeks.map((week) => week.dates.size)),
    longestActiveWeekRun: activeWeeks.progress,
  }
}
