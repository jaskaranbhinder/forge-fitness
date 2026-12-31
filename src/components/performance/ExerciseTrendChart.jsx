import { useMemo } from 'react'
import { getExerciseTrend } from '../../utils/exercisePerformance.js'

const chartRanges = [
  { id: '30-days', label: '30 days' },
  { id: '90-days', label: '90 days' },
  { id: 'all', label: 'All time' },
]

function shortDate(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(new Date(year, month - 1, day))
}

function ExerciseTrendChart({ exerciseName, exerciseSessions, range, onRangeChange, metric, onMetricChange, today }) {
  const points = useMemo(() => getExerciseTrend(exerciseSessions, { metric, range, today }), [exerciseSessions, metric, range, today])
  const maxValue = Math.max(1, ...points.map((point) => point.value))
  const plotted = points.map((point, index) => ({
    ...point,
    x: points.length === 1 ? 500 : 58 + (index / (points.length - 1)) * 884,
    y: 214 - (point.value / maxValue) * 174,
  }))
  const ticks = [0, maxValue / 2, maxValue]
  const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
  const metricLabel = metric === 'volume' ? 'exercise volume (kg)' : 'heaviest completed weight (kg)'

  return (
    <section className="performance-chart-card" aria-labelledby="performance-chart-heading">
      <div className="performance-section-heading">
        <div><p className="page__eyebrow">RECORDED PERFORMANCE</p><h2 id="performance-chart-heading">Session trend</h2></div>
        <div className="performance-chart-controls">
          <label>
            <span className="performance-sr-only">Chart metric</span>
            <select value={metric} onChange={(event) => onMetricChange(event.target.value)}>
              <option value="weight">Heaviest weight</option>
              <option value="volume">Session volume</option>
            </select>
          </label>
          <div className="performance-range-controls" role="group" aria-label="Chart date range">
            {chartRanges.map(({ id, label }) => (
              <button aria-pressed={range === id} className={range === id ? 'is-selected' : ''} key={id} onClick={() => onRangeChange(id)} type="button">{label}</button>
            ))}
          </div>
        </div>
      </div>

      {plotted.length ? (
        <>
          <div className="performance-chart-wrap">
            <svg className="performance-chart" viewBox="0 0 1000 270" role="img" aria-labelledby="performance-svg-title performance-svg-desc">
              <title id="performance-svg-title">{exerciseName} recorded {metricLabel} by session</title>
              <desc id="performance-svg-desc">{plotted.length} completed workout {plotted.length === 1 ? 'session' : 'sessions'} shown in chronological order. The chart uses actual logged session values.</desc>
              {ticks.map((tick, index) => {
                const y = 214 - (tick / maxValue) * 174
                return <g key={`${tick}-${index}`}><line x1="58" x2="942" y1={y} y2={y} className="performance-chart__gridline" /><text x="48" y={y + 4} textAnchor="end" className="performance-chart__tick">{numberFormat.format(tick)}</text></g>
              })}
              {plotted.length > 1 && <polyline className="performance-chart__line" points={plotted.map((point) => `${point.x},${point.y}`).join(' ')} />}
              {plotted.map((point) => (
                <circle className="performance-chart__point" cx={point.x} cy={point.y} key={point.sessionId} r="5">
                  <title>{`${shortDate(point.date)}: ${numberFormat.format(point.value)} kg`}</title>
                </circle>
              ))}
              <text x="58" y="252" className="performance-chart__date">{shortDate(plotted[0].date)}</text>
              {plotted.length > 1 && <text x="942" y="252" textAnchor="end" className="performance-chart__date">{shortDate(plotted.at(-1).date)}</text>}
            </svg>
          </div>
          <p className="performance-chart__note">Recorded values only; the line does not predict future performance. {metric === 'weight' && points.every((point) => point.value === 0) ? 'All logged external weights are 0 kg.' : ''}</p>
          <details className="performance-chart-data">
            <summary>View chart data</summary>
            <ol>
              {plotted.map((point) => <li key={point.sessionId}><span>{shortDate(point.date)}</span><strong>{numberFormat.format(point.value)} kg</strong></li>)}
            </ol>
          </details>
        </>
      ) : (
        <p className="performance-chart__empty">No completed exercise sessions in this date range.</p>
      )}
    </section>
  )
}

export default ExerciseTrendChart
