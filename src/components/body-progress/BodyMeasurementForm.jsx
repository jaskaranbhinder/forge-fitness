import { useMemo, useState } from 'react'
import { bodyMetricRegistry, getTodayLocalDate, validateMeasurementInput } from '../../utils/bodyMeasurements.js'

function BodyMeasurementForm({ entry, onCancel, onSave }) {
  const today = getTodayLocalDate()
  const [date, setDate] = useState(entry?.date ?? today)
  const [weightKg, setWeightKg] = useState(entry?.weightKg == null ? '' : String(entry.weightKg))
  const [measurementsCm, setMeasurementsCm] = useState(() => Object.fromEntries(
    bodyMetricRegistry.filter((metric) => metric.key !== 'weightKg').map((metric) => [metric.key, entry?.measurementsCm?.[metric.key] == null ? '' : String(entry.measurementsCm[metric.key])]),
  ))
  const [notes, setNotes] = useState(entry?.notes ?? '')
  const [errors, setErrors] = useState({})
  const remaining = useMemo(() => 500 - notes.length, [notes])
  const additionalGroups = [...new Set(bodyMetricRegistry.slice(4).map((metric) => metric.group))]

  function handleSubmit(event) {
    event.preventDefault()
    const input = { date, weightKg, measurementsCm, notes }
    const validation = validateMeasurementInput(input)
    if (!validation.valid) {
      setErrors(validation.errors)
      return
    }
    const result = onSave(input)
    if (result?.errors) setErrors(result.errors)
  }

  function updateMeasurement(key, value) {
    setMeasurementsCm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined, entry: undefined }))
  }

  function renderMetricInput(metric) {
    const value = metric.key === 'weightKg' ? weightKg : measurementsCm[metric.key]
    const id = `body-metric-${metric.key}`
    const errorId = `${id}-error`
    const describedBy = errors[metric.key] ? errorId : undefined
    return (
      <div className="body-form__field" key={metric.key}>
        <label htmlFor={id}>{metric.label} <span>({metric.unit})</span></label>
        <input
          aria-describedby={describedBy}
          aria-invalid={Boolean(errors[metric.key])}
          id={id}
          inputMode="decimal"
          max={metric.max}
          min={metric.min}
          onChange={(event) => {
            if (metric.key === 'weightKg') {
              setWeightKg(event.target.value)
              setErrors((current) => ({ ...current, weightKg: undefined, entry: undefined }))
            } else updateMeasurement(metric.key, event.target.value)
          }}
          placeholder="—"
          step={metric.step}
          type="number"
          value={value}
        />
        {errors[metric.key] && <small className="body-form__error" id={errorId}>{errors[metric.key]}</small>}
      </div>
    )
  }

  return (
    <form className="body-form" noValidate onSubmit={handleSubmit}>
      <div className="body-form__header"><div><p className="page__eyebrow">BODY PROGRESS</p><h2>{entry ? 'Edit measurements' : 'Log measurements'}</h2></div></div>
      <div className="body-form__primary-grid">
        <div className="body-form__field">
          <label htmlFor="body-entry-date">Date</label>
          <input aria-describedby={errors.date ? 'body-entry-date-error' : undefined} aria-invalid={Boolean(errors.date)} id="body-entry-date" max={today} onChange={(event) => { setDate(event.target.value); setErrors((current) => ({ ...current, date: undefined })) }} type="date" value={date} />
          {errors.date && <small className="body-form__error" id="body-entry-date-error">{errors.date}</small>}
        </div>
        {renderMetricInput(bodyMetricRegistry[0])}
      </div>

      <fieldset className="body-form__fieldset">
        <legend>Main measurements</legend>
        <div className="body-form__metric-grid">{bodyMetricRegistry.slice(1, 4).map(renderMetricInput)}</div>
      </fieldset>

      <details className="body-form__additional" open={Boolean(entry && bodyMetricRegistry.slice(4).some((metric) => entry.measurementsCm?.[metric.key] != null))}>
        <summary>Additional measurements</summary>
        <div className="body-form__metric-grid">
          {additionalGroups.map((group) => (
            <div className="body-form__group" key={group}>
              <h3>{group}</h3>
              <div className="body-form__metric-grid">{bodyMetricRegistry.filter((item) => item.group === group && item.key !== 'weightKg' && !['waist', 'chest', 'shoulders'].includes(item.key)).map(renderMetricInput)}</div>
            </div>
          ))}
        </div>
      </details>

      <div className="body-form__field body-form__notes">
        <label htmlFor="body-entry-notes">Notes <span>(optional)</span></label>
        <textarea aria-describedby={`body-entry-notes-count${errors.notes ? ' body-entry-notes-error' : ''}`} aria-invalid={Boolean(errors.notes)} id="body-entry-notes" maxLength={500} onChange={(event) => { setNotes(event.target.value); setErrors((current) => ({ ...current, notes: undefined })) }} rows={3} value={notes} />
        <small id="body-entry-notes-count">{remaining} characters remaining</small>
        {errors.notes && <small className="body-form__error" id="body-entry-notes-error">{errors.notes}</small>}
      </div>
      {errors.entry && <p className="body-form__error body-form__entry-error" role="alert">{errors.entry}</p>}
      <div className="body-form__actions">
        <button className="body-progress-button body-progress-button--primary" type="submit">{entry ? 'Save changes' : 'Save measurements'}</button>
        <button className="body-progress-button body-progress-button--secondary" onClick={onCancel} type="button">Cancel</button>
      </div>
    </form>
  )
}

export default BodyMeasurementForm
