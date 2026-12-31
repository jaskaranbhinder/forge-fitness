import { getExerciseById } from './exercises.js'
import { readBodyMeasurements } from './bodyMeasurements.js'
import { buildBodyProgressOverview, formatLocalMeasurementDate, formatMetricValue } from './bodyProgress.js'
import { getLatestBrokenRecordEvent, getPersonalRecordData } from './personalRecords.js'
import { getCalendarConsistency } from './workoutCalendar.js'
import { getExternalVolume } from './workoutInsights.js'
import { filterWorkoutHistory, formatWorkoutDate, readWorkoutHistory } from './workoutHistory.js'

const helpText = 'I can help with workout history, training consistency, personal records, body measurements, and workout insights.'

export function respondToFitnessPrompt(prompt, { history = readWorkoutHistory(), bodyEntries = readBodyMeasurements().entries, now = new Date() } = {}) {
  const query = String(prompt ?? '').trim().toLocaleLowerCase()
  if (!query || query === 'help' || query.includes('what can you do')) return helpText
  const consistency = getCalendarConsistency(history, now)
  const recordData = getPersonalRecordData(history)
  const body = buildBodyProgressOverview(bodyEntries)

  if (query.includes('consisten') || query.includes('streak')) return `This week: ${consistency.currentWeekWorkouts} completed ${consistency.currentWeekWorkouts === 1 ? 'workout' : 'workouts'}. Your active-week streak is ${consistency.currentStreak} ${consistency.currentStreak === 1 ? 'week' : 'weeks'}; your longest is ${consistency.longestStreak} ${consistency.longestStreak === 1 ? 'week' : 'weeks'}.`
  if (query.includes('latest workout') || query.includes('last workout')) {
    const latest = history.slice().sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt) || a.id.localeCompare(b.id))[0]
    return latest ? `Your latest completed workout was "${latest.title}" on ${formatWorkoutDate(latest)} with ${latest.exercises.length} exercises.` : 'There are no completed workouts in your history yet.'
  }
  if (query.includes('record')) {
    const event = getLatestBrokenRecordEvent(recordData)
    if (event) return `Your latest broken personal record was ${event.exerciseName}: ${event.recordType === 'heaviest_external_load' ? `${event.value} kg` : event.recordType === 'reps_at_load' ? `${event.value} reps at ${event.loadKg} kg` : `${event.value} kg exercise-session volume`}, recorded ${formatWorkoutDate({ finishedAt: event.finishedAt })}.`
    const best = recordData.records[0]
    return best ? `You have records for ${recordData.records.length} exercises. Your most recent record entry is for ${best.exerciseName}.` : 'No eligible personal records are available yet. Finish a workout with valid completed sets to start recording them.'
  }
  if (query.includes('body') || query.includes('waist') || query.includes('weight')) {
    const metric = query.includes('waist') ? body.metrics.waist : body.metrics.weightKg
    const label = query.includes('waist') ? 'waist' : 'body weight'
    return metric.latest ? `Your latest recorded ${label} is ${formatMetricValue(metric.latestValue, metric.metric.key)} on ${formatLocalMeasurementDate(metric.latest.date)}.` : `You have not recorded ${label} yet.`
  }
  if (query.includes('volume') || query.includes('weekly training')) {
    const sessions = filterWorkoutHistory(history, { period: 'this-week', referenceDate: now })
    const total = sessions.reduce((sum, session) => sum + getExternalVolume(session), 0)
    return `Your completed external-load volume this week is ${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(total)} kg. Bodyweight-only sets are not included.`
  }
  if (query.includes('strong') || query.includes('best exercise')) {
    const latest = history.slice().sort((a, b) => Date.parse(b.finishedAt) - Date.parse(a.finishedAt) || a.id.localeCompare(b.id))[0]
    if (!latest) return 'There are no completed workouts to review yet.'
    let highest = null
    for (const item of latest.exercises) for (const set of item.sets) {
      const exercise = getExerciseById(item.exerciseId)
      if (exercise?.trackingType === 'weight_reps' && exercise.equipment !== 'bodyweight' && set.completed && Number.isFinite(set.weightKg) && Number.isInteger(set.reps) && (!highest || set.weightKg > highest.weightKg)) highest = { exerciseId: item.exerciseId, weightKg: set.weightKg, reps: set.reps }
    }
    const name = highest && recordData.records.find((record) => record.exerciseId === highest.exerciseId)?.exerciseName
    return highest ? `In your latest workout, ${name ?? 'an exercise'} had the highest logged external set at ${highest.weightKg} kg x ${highest.reps} reps. Loads across different exercises are not directly comparable.` : 'Your latest workout has no valid completed weight-and-repetition set to compare.'
  }
  if (query.includes('insight') || query.includes('workouts this week')) return `You have completed ${consistency.currentWeekWorkouts} ${consistency.currentWeekWorkouts === 1 ? 'workout' : 'workouts'} this week.`
  return helpText
}

export const FITNESS_ASSISTANT_QUICK_PROMPTS = [
  { label: 'My consistency', prompt: 'Show my workout consistency' },
  { label: 'My latest workout', prompt: 'Show my latest workout' },
  { label: 'My records', prompt: 'Show my personal records' },
  { label: 'My body progress', prompt: 'Show my body progress' },
  { label: 'My weekly volume', prompt: 'Show my weekly training volume' },
]
