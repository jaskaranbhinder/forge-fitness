import { ArrowRight, Ruler } from 'lucide-react'
import { Link } from 'react-router-dom'
import { readBodyMeasurements } from '../../utils/bodyMeasurements.js'
import { buildBodyProgressOverview, formatMetricValue } from '../../utils/bodyProgress.js'

function BodyProgressPreview() {
  const result = readBodyMeasurements()
  const overview = buildBodyProgressOverview(result.entries)
  const weight = overview.metrics.weightKg
  const waist = overview.metrics.waist
  const hasValue = Boolean(weight.latest || waist.latest)
  return (
    <section className="body-dashboard-preview" aria-label="Body progress">
      <div className="body-dashboard-preview__icon"><Ruler aria-hidden="true" /></div>
      <div className="body-dashboard-preview__content">
        <p className="page__eyebrow">BODY PROGRESS</p>
        {hasValue ? <dl><div><dt>Latest weight</dt><dd>{weight.latest ? formatMetricValue(weight.latestValue, 'weightKg') : '—'}</dd></div><div><dt>Waist</dt><dd>{waist.latest ? formatMetricValue(waist.latestValue, 'waist') : '—'}</dd></div></dl> : <p>No measurements logged yet.</p>}
        {['invalid', 'invalid-json', 'unsupported-version', 'unavailable', 'partial'].includes(result.status) && <small>Some body progress data may need attention.</small>}
      </div>
      <Link aria-label={hasValue ? 'View body progress' : 'Start tracking body progress'} to="/body-progress"><span>{hasValue ? 'View body progress' : 'Start tracking'}</span><ArrowRight aria-hidden="true" /></Link>
    </section>
  )
}

export default BodyProgressPreview
