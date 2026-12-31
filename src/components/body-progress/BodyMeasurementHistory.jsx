import { useEffect, useMemo, useRef, useState } from 'react'
import { bodyMetricRegistry } from '../../utils/bodyMeasurements.js'
import { formatLocalMeasurementDate, formatMetricValue } from '../../utils/bodyProgress.js'

function BodyMeasurementCard({ entry, onEdit, onRequestDelete, disabled }) {
  const recorded = bodyMetricRegistry.filter((metric) => metric.key === 'weightKg'
    ? entry.weightKg !== null
    : entry.measurementsCm[metric.key] !== null)
  return (
    <article className="body-history-card">
      <header><h3><time dateTime={entry.date}>{formatLocalMeasurementDate(entry.date)}</time></h3><div className="body-history-card__actions"><button aria-label={`Edit measurements from ${formatLocalMeasurementDate(entry.date)}`} disabled={disabled} onClick={() => onEdit(entry)} type="button">Edit</button><button aria-label={`Delete measurements from ${formatLocalMeasurementDate(entry.date)}`} className="is-danger" disabled={disabled} onClick={() => onRequestDelete(entry)} type="button">Delete</button></div></header>
      <dl className="body-history-card__values">{recorded.map((metric) => <div key={metric.key}><dt>{metric.label}</dt><dd>{formatMetricValue(metric.key === 'weightKg' ? entry.weightKg : entry.measurementsCm[metric.key], metric.key)}</dd></div>)}</dl>
      {entry.notes && <p className="body-history-card__notes">{entry.notes}</p>}
    </article>
  )
}

function DeleteMeasurementDialog({ entry, onCancel, onDelete }) {
  const dialogRef = useRef(null)
  const [failure, setFailure] = useState(null)
  const error = entry && failure?.id === entry.id ? failure.message : ''
  useEffect(() => {
    const dialog = dialogRef.current
    if (entry && dialog && !dialog.open) dialog.showModal()
    if (!entry && dialog?.open) dialog.close()
  }, [entry])

  function cancelDialog() {
    setFailure(null)
    onCancel()
  }

  function confirmDelete() {
    const result = onDelete(entry.id)
    if (result?.ok) cancelDialog()
    else setFailure({ id: entry.id, message: result?.error ?? 'The entry could not be deleted.' })
  }

  return (
    <dialog className="body-delete-dialog" onCancel={(event) => { event.preventDefault(); cancelDialog() }} ref={dialogRef}>
      {entry && <>
        <p className="page__eyebrow">BODY PROGRESS</p>
        <h2>Delete this measurement entry?</h2>
        <p>This will permanently remove the body measurements logged on {formatLocalMeasurementDate(entry.date)} from this browser.</p>
        {error && <p className="body-form__error" role="alert">{error}</p>}
        <div className="body-form__actions"><button autoFocus className="body-progress-button body-progress-button--secondary" onClick={cancelDialog} type="button">Cancel</button><button className="body-progress-button body-progress-button--danger" onClick={confirmDelete} type="button">Delete entry</button></div>
      </>}
    </dialog>
  )
}

function BodyMeasurementHistory({ entries, onEdit, onDelete, disabled = false }) {
  const [filter, setFilter] = useState('all')
  const [pendingDelete, setPendingDelete] = useState(null)
  const filteredEntries = useMemo(() => entries.filter((entry) => filter === 'all' || (filter === 'weightKg'
    ? entry.weightKg !== null
    : entry.measurementsCm[filter] !== null)).slice().reverse(), [entries, filter])
  const metric = bodyMetricRegistry.find((item) => item.key === filter)

  return (
    <section className="body-progress-section body-history-section" aria-labelledby="body-history-heading">
      <div className="body-progress-section__heading"><div><p className="page__eyebrow">YOUR ENTRIES</p><h2 id="body-history-heading">Measurement history</h2></div>{entries.length > 0 && <label className="body-history-filter"><span>Filter entries</span><select onChange={(event) => setFilter(event.target.value)} value={filter}><option value="all">All entries</option>{bodyMetricRegistry.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>}</div>
      {filteredEntries.length ? <ol className="body-history-list">{filteredEntries.map((entry) => <li key={entry.id}><BodyMeasurementCard disabled={disabled} entry={entry} onEdit={onEdit} onRequestDelete={setPendingDelete} /></li>)}</ol> : <div className="body-history-empty"><h3>{entries.length ? `No entries include ${metric?.label.toLowerCase() ?? 'this metric'}.` : 'No measurements logged yet.'}</h3><p>{entries.length ? 'Choose another metric filter to review your entries.' : 'Your saved body weight and measurements will appear here.'}</p></div>}
      <DeleteMeasurementDialog entry={pendingDelete} onCancel={() => setPendingDelete(null)} onDelete={onDelete} />
      {disabled && <p className="body-progress-note">Editing is unavailable while stored data needs attention.</p>}
    </section>
  )
}

export default BodyMeasurementHistory
