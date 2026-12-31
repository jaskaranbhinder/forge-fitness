import { bodyMetricRegistry } from '../../utils/bodyMeasurements.js'
import { formatLocalMeasurementDate, formatMetricChange, formatMetricValue } from '../../utils/bodyProgress.js'

function MetricCard({ metric, result, featured = false }) {
  return (
    <article className={`body-metric-card${featured ? ' body-metric-card--featured' : ''}`}>
      <div className="body-metric-card__heading"><h3>{metric.label}</h3>{result.latest && <time dateTime={result.latest.date}>{formatLocalMeasurementDate(result.latest.date)}</time>}</div>
      {result.latest ? (
        <>
          <p className="body-metric-card__value">{formatMetricValue(result.latestValue, metric.key)}</p>
          {result.previous ? <p className="body-metric-card__comparison">Previous: {formatMetricValue(result.previousValue, metric.key)} <span>({formatMetricChange(result.changeFromPrevious, metric.key)})</span></p> : <p className="body-metric-card__comparison">First recorded value</p>}
          {result.baseline && <p className="body-metric-card__baseline">{result.latest.id === result.baseline.id ? 'Baseline entry' : `From baseline ${formatMetricValue(result.baselineValue, metric.key)} on ${formatLocalMeasurementDate(result.baseline.date)}: ${formatMetricChange(result.changeFromBaseline, metric.key)}${Number.isFinite(result.percentageFromBaseline) ? ` · ${formatMetricChange(result.percentageFromBaseline, metric.key, { percent: true })}` : ''}`}</p>}
        </>
      ) : <p className="body-metric-card__missing">No measurement recorded</p>}
    </article>
  )
}

function BodyProgressOverview({ overview }) {
  const weight = overview.metrics.weightKg
  const mainMetrics = ['waist', 'chest', 'shoulders', 'leftUpperArm', 'rightUpperArm']
    .map((key) => overview.metrics[key])
  const additional = bodyMetricRegistry.filter((metric) => !['weightKg', ...mainMetrics.map((result) => result.metric.key)].includes(metric.key))

  return (
    <>
      <section className="body-progress-section" aria-labelledby="body-weight-overview-heading">
        <div className="body-progress-section__heading"><div><p className="page__eyebrow">LATEST AVAILABLE VALUE</p><h2 id="body-weight-overview-heading">Body weight</h2></div></div>
        <MetricCard featured metric={weight.metric} result={weight} />
      </section>
      <section className="body-progress-section" aria-labelledby="measurement-overview-heading">
        <div className="body-progress-section__heading"><div><p className="page__eyebrow">LATEST PER METRIC</p><h2 id="measurement-overview-heading">Measurements</h2></div></div>
        <div className="body-metric-grid">{mainMetrics.map((result) => <MetricCard key={result.metric.key} metric={result.metric} result={result} />)}</div>
        <details className="body-progress-additional">
          <summary>Additional measurements <span>{additional.length}</span></summary>
          <div className="body-metric-grid">{additional.map((metric) => <MetricCard key={metric.key} metric={metric} result={overview.metrics[metric.key]} />)}</div>
        </details>
      </section>
    </>
  )
}

export default BodyProgressOverview
