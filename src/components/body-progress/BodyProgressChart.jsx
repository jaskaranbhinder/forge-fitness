import { useMemo, useState } from 'react'
import { bodyMetricRegistry } from '../../utils/bodyMeasurements.js'
import { buildMetricChartPoints, formatMetricValue, formatLocalMeasurementDate } from '../../utils/bodyProgress.js'

const ranges = [
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: 'all', label: 'All time' },
]

function RangeControls({ value, onChange, label }) {
  return <div className="body-progress-ranges" role="group" aria-label={label}>{ranges.map((range) => <button aria-pressed={value === range.id} className={value === range.id ? 'is-selected' : ''} key={range.id} onClick={() => onChange(range.id)} type="button">{range.label}</button>)}</div>
}

function BodyProgressChart({ entries, metricKey, onMetricChange, showMetricSelect = false, title, chartId }) {
  const [range, setRange] = useState('all')
  const metric = bodyMetricRegistry.find((item) => item.key === metricKey) ?? bodyMetricRegistry[0]
  const chart = useMemo(() => buildMetricChartPoints(entries, metric.key, range), [entries, metric.key, range])
  const xLabels = chart.points.length > 1
    ? [...new Map([chart.points[0], chart.points[Math.floor((chart.points.length - 1) / 2)], chart.points.at(-1)].map((point) => [point.id, point])).values()]
    : chart.points

  return (
    <section className="body-progress-section body-chart-section" aria-labelledby={`${chartId}-heading`}>
      <div className="body-progress-section__heading">
        <div><p className="page__eyebrow">RECORDED MEASUREMENTS</p><h2 id={`${chartId}-heading`}>{title}</h2></div>
        {showMetricSelect && <label className="body-chart-select"><span>Measurement</span><select aria-label="Select measurement trend" onChange={(event) => onMetricChange(event.target.value)} value={metric.key}>{bodyMetricRegistry.filter((item) => item.key !== 'weightKg').map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>}
      </div>
      <RangeControls label={`${metric.label} chart date range`} onChange={setRange} value={range} />
      {chart.points.length ? (
        <>
          <p className="body-chart-context">{range === 'all' ? 'All recorded entries' : `${ranges.find((item) => item.id === range).label} ending ${formatLocalMeasurementDate(chart.anchorDate)}`}</p>
          <div className="body-chart" role="group" aria-label={`${metric.label} trend chart`}>
            <svg aria-describedby={`${chartId}-description`} aria-labelledby={`${chartId}-svg-title`} className="body-chart__svg" preserveAspectRatio="xMidYMid meet" role="img" viewBox={`0 0 ${chart.width} ${chart.height}`}>
              <title id={`${chartId}-svg-title`}>{metric.label} trend in ${metric.unit}</title>
              <desc id={`${chartId}-description`}>{chart.points.length} recorded {metric.label.toLowerCase()} values, ranging from {formatMetricValue(Math.min(...chart.points.map((point) => point.value)), metric.key)} to {formatMetricValue(Math.max(...chart.points.map((point) => point.value)), metric.key)}. The data is shown without interpolating missing measurements.</desc>
              <line className="body-chart__axis" x1="50" x2="582" y1="18" y2="18" />
              <line className="body-chart__axis" x1="50" x2="582" y1="182" y2="182" />
              <text className="body-chart__axis-label" textAnchor="end" x="44" y="23">{chart.max.toFixed(1)} {metric.unit}</text>
              <text className="body-chart__axis-label" textAnchor="end" x="44" y="187">{chart.min.toFixed(1)} {metric.unit}</text>
              {chart.points.length > 1 && <path className="body-chart__line" d={chart.path} />}
              {chart.points.map((point) => <circle className="body-chart__point" key={point.id} r="4.5" cx={point.x} cy={point.y}><title>{formatLocalMeasurementDate(point.date)}: {formatMetricValue(point.value, metric.key)}</title></circle>)}
              {xLabels.map((point) => <text className="body-chart__date-label" key={`date-${point.id}`} textAnchor={point === xLabels[0] ? 'start' : point === xLabels.at(-1) ? 'end' : 'middle'} x={point.x} y="207">{point.dateLabel}</text>)}
            </svg>
          </div>
          {chart.points.length === 1 && <p className="body-chart__note">One entry is recorded. More measurements will show how this value changes over time.</p>}
          <ol className="body-chart__data body-progress-sr-only" aria-label={`${metric.label} plotted data`}>
            {chart.points.map((point) => <li key={`data-${point.id}`}>{formatLocalMeasurementDate(point.date)}: {formatMetricValue(point.value, metric.key)}</li>)}
          </ol>
        </>
      ) : (
        <div className="body-chart__empty"><p>No {metric.label.toLowerCase()} data yet.</p><span>Log this measurement to start building its trend.</span></div>
      )}
    </section>
  )
}

export default BodyProgressChart
