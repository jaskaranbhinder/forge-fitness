import { bodyMetricRegistry, sortMeasurementEntries } from './bodyMeasurements.js'

function metricValue(entry, metricKey) {
  if (metricKey === 'weightKg') return entry?.weightKg
  return entry?.measurementsCm?.[metricKey]
}

function validMetricValue(value, metricKey) {
  const metric = bodyMetricRegistry.find((item) => item.key === metricKey)
  return metric && typeof value === 'number' && Number.isFinite(value) && value >= metric.min && value <= metric.max
}

export function getMetricEntries(entries, metricKey) {
  if (!bodyMetricRegistry.some((metric) => metric.key === metricKey)) return []
  return sortMeasurementEntries(entries).filter((entry) => validMetricValue(metricValue(entry, metricKey), metricKey))
}

export function getLatestMetricEntry(entries, metricKey) {
  return getMetricEntries(entries, metricKey).at(-1) ?? null
}

export function getPreviousMetricEntry(entries, metricKey) {
  const metricEntries = getMetricEntries(entries, metricKey)
  return metricEntries.length > 1 ? metricEntries.at(-2) : null
}

export function getBaselineMetricEntry(entries, metricKey) {
  return getMetricEntries(entries, metricKey)[0] ?? null
}

export function getMetricChange(currentValue, previousValue) {
  if (!Number.isFinite(currentValue) || !Number.isFinite(previousValue)) return null
  return currentValue - previousValue
}

export function getMetricPercentageChange(currentValue, baselineValue) {
  if (!Number.isFinite(currentValue) || !Number.isFinite(baselineValue) || baselineValue === 0) return null
  return ((currentValue - baselineValue) / baselineValue) * 100
}

function dateOrdinal(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000)
}

export function filterMetricEntriesByRange(entries, metricKey, range = 'all') {
  const metricEntries = getMetricEntries(entries, metricKey)
  if (range === 'all' || !['30d', '90d'].includes(range) || !metricEntries.length) return metricEntries
  const anchor = metricEntries.at(-1).date
  const days = range === '30d' ? 30 : 90
  const startOrdinal = dateOrdinal(anchor) - (days - 1)
  const endOrdinal = dateOrdinal(anchor)
  return metricEntries.filter((entry) => {
    const ordinal = dateOrdinal(entry.date)
    return ordinal >= startOrdinal && ordinal <= endOrdinal
  })
}

function dateLabel(dateKey, options = { day: 'numeric', month: 'short' }) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, options).format(new Date(year, month - 1, day, 12))
}

export function buildMetricChartPoints(entries, metricKey, range = 'all') {
  const records = filterMetricEntriesByRange(entries, metricKey, range)
  if (!records.length) return { points: [], path: '', min: null, max: null, unit: bodyMetricRegistry.find((metric) => metric.key === metricKey)?.unit ?? '', anchorDate: null, dateRange: null }

  const metric = bodyMetricRegistry.find((item) => item.key === metricKey)
  const width = 600
  const height = 220
  const left = 50
  const right = 18
  const top = 18
  const bottom = 38
  const plotWidth = width - left - right
  const plotHeight = height - top - bottom
  const values = records.map((entry) => metricValue(entry, metricKey))
  const valueMin = Math.min(...values)
  const valueMax = Math.max(...values)
  const padding = valueMax === valueMin ? Math.max(valueMax * 0.04, 0.5) : (valueMax - valueMin) * 0.12
  const min = valueMin - padding
  const max = valueMax + padding
  const firstOrdinal = dateOrdinal(records[0].date)
  const lastOrdinal = dateOrdinal(records.at(-1).date)
  const anchorOrdinal = lastOrdinal
  const rangeDays = range === '30d' ? 30 : range === '90d' ? 90 : null
  const domainStart = rangeDays ? anchorOrdinal - rangeDays + 1 : firstOrdinal
  const domainEnd = rangeDays ? anchorOrdinal : lastOrdinal
  const sameDateGroups = new Map()
  for (const entry of records) sameDateGroups.set(entry.date, [...(sameDateGroups.get(entry.date) ?? []), entry])

  const points = records.map((entry) => {
    const group = sameDateGroups.get(entry.date)
    const groupIndex = group.findIndex((item) => item.id === entry.id)
    const baseX = domainStart === domainEnd
      ? left + plotWidth / 2
      : left + ((dateOrdinal(entry.date) - domainStart) / (domainEnd - domainStart)) * plotWidth
    const sameDateOffset = group.length > 1 ? (groupIndex - (group.length - 1) / 2) * Math.min(8, 18 / group.length) : 0
    const value = metricValue(entry, metricKey)
    const y = top + ((max - value) / (max - min)) * plotHeight
    return { id: entry.id, date: entry.date, dateLabel: dateLabel(entry.date), value, x: Math.max(left, Math.min(width - right, baseX + sameDateOffset)), y }
  })
  return {
    points,
    path: points.map((point, index) => `${index ? 'L' : 'M'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`).join(' '),
    width,
    height,
    min,
    max,
    unit: metric.unit,
    anchorDate: records.at(-1).date,
    dateRange: { start: records[0].date, end: records.at(-1).date },
  }
}

export function buildBodyProgressOverview(entries) {
  const metrics = Object.fromEntries(bodyMetricRegistry.map((metric) => {
    const values = getMetricEntries(entries, metric.key)
    const latest = values.at(-1) ?? null
    const previous = values.length > 1 ? values.at(-2) : null
    const baseline = values[0] ?? null
    const valueOf = (entry) => entry ? metricValue(entry, metric.key) : null
    return [metric.key, {
      metric,
      latest,
      previous,
      baseline,
      latestValue: valueOf(latest),
      previousValue: valueOf(previous),
      baselineValue: valueOf(baseline),
      changeFromPrevious: latest && previous ? getMetricChange(valueOf(latest), valueOf(previous)) : null,
      changeFromBaseline: latest && baseline ? getMetricChange(valueOf(latest), valueOf(baseline)) : null,
      percentageFromBaseline: latest && baseline ? getMetricPercentageChange(valueOf(latest), valueOf(baseline)) : null,
    }]
  }))
  return { metrics, latestWeight: metrics.weightKg, circumference: Object.fromEntries(Object.entries(metrics).filter(([key]) => key !== 'weightKg')) }
}

export function formatMetricValue(value, metricKey) {
  if (!Number.isFinite(value)) return '—'
  const metric = bodyMetricRegistry.find((item) => item.key === metricKey)
  if (!metric) return '—'
  return `${new Intl.NumberFormat(undefined, { minimumFractionDigits: metric.precision, maximumFractionDigits: metric.precision }).format(value)} ${metric.unit}`
}

export function formatMetricChange(value, metricKey, { percent = false } = {}) {
  if (!Number.isFinite(value)) return '—'
  const metric = bodyMetricRegistry.find((item) => item.key === metricKey)
  if (!metric) return '—'
  const rounded = Number(value.toFixed(1))
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : ''
  const amount = Math.abs(rounded).toFixed(1)
  return percent ? `${sign}${amount}%` : `${sign}${amount} ${metric.unit}`
}

export function formatLocalMeasurementDate(dateKey, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (typeof dateKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return 'Date unavailable'
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return 'Date unavailable'
  return new Intl.DateTimeFormat(undefined, options).format(date)
}
