export function getWeekDates(referenceDate = new Date()) {
  const localDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  )
  const mondayOffset = (localDate.getDay() + 6) % 7
  const monday = new Date(
    localDate.getFullYear(),
    localDate.getMonth(),
    localDate.getDate() - mondayOffset,
  )

  return Array.from({ length: 7 }, (_, index) => new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + index,
  ))
}

export function getLocalDateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function formatDashboardDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date)
}
