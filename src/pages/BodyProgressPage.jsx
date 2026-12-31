import { useState } from 'react'
import { ArrowLeft, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import BodyMeasurementForm from '../components/body-progress/BodyMeasurementForm.jsx'
import BodyMeasurementHistory from '../components/body-progress/BodyMeasurementHistory.jsx'
import BodyProgressChart from '../components/body-progress/BodyProgressChart.jsx'
import BodyProgressEmptyState from '../components/body-progress/BodyProgressEmptyState.jsx'
import BodyProgressOverview from '../components/body-progress/BodyProgressOverview.jsx'
import { bodyMetricRegistry, createMeasurementEntry, deleteMeasurementEntry, readBodyMeasurements, updateMeasurementEntry } from '../utils/bodyMeasurements.js'
import { buildBodyProgressOverview, getMetricEntries } from '../utils/bodyProgress.js'

function BodyProgressPage() {
  const [stored, setStored] = useState(readBodyMeasurements)
  const [editingEntry, setEditingEntry] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [storageError, setStorageError] = useState('')
  const [selectedMetric, setSelectedMetric] = useState(() => {
    const entries = readBodyMeasurements().entries
    if (getMetricEntries(entries, 'waist').length) return 'waist'
    return bodyMetricRegistry.slice(1).find((metric) => getMetricEntries(entries, metric.key).length)?.key ?? 'waist'
  })
  const { entries, status } = stored
  const overview = buildBodyProgressOverview(entries)
  const canWrite = status === 'missing' || status === 'valid'

  function openCreate() {
    setEditingEntry(null)
    setStorageError('')
    setFormOpen(true)
  }

  function openEdit(entry) {
    setEditingEntry(entry)
    setStorageError('')
    setFormOpen(true)
  }

  function saveEntry(input) {
    const result = editingEntry
      ? updateMeasurementEntry(editingEntry.id, input)
      : createMeasurementEntry(input)
    if (!result.ok) {
      if (result.reason === 'validation') return { errors: result.errors }
      setStorageError(result.error ?? 'The measurement entry could not be saved.')
      return result
    }
    setStored({ status: 'valid', entries: result.entries, error: null })
    if (!getMetricEntries(result.entries, selectedMetric).length) {
      const firstAvailable = bodyMetricRegistry.slice(1).find((metric) => getMetricEntries(result.entries, metric.key).length)
      if (firstAvailable) setSelectedMetric(firstAvailable.key)
    }
    setStorageError('')
    setFormOpen(false)
    setEditingEntry(null)
    setMessage(editingEntry ? 'Measurements updated.' : 'Measurements saved.')
    return result
  }

  function deleteEntry(id) {
    const result = deleteMeasurementEntry(id)
    if (result.ok) {
      setStored({ status: 'valid', entries: result.entries, error: null })
      setMessage('Measurement entry deleted.')
      setStorageError('')
    }
    return result
  }

  return (
    <div className="body-progress-page">
      <header className="page__header body-progress-page__header">
        <Link className="body-progress-back" to="/progress"><ArrowLeft aria-hidden="true" /> Progress</Link>
        <p className="page__eyebrow">BODY &amp; MEASUREMENTS</p>
        <h1>Body Progress</h1>
        <p className="page__description">Track the changes that the scale alone cannot show.</p>
        {canWrite && <button className="body-progress-button body-progress-button--primary body-progress-page__log" onClick={openCreate} type="button"><Plus aria-hidden="true" /> Log measurements</button>}
      </header>

      {message && <p className="body-progress-toast" role="status">{message}<button aria-label="Dismiss message" onClick={() => setMessage('')} type="button">Dismiss</button></p>}
      {storageError && <p className="body-progress-alert" role="alert">{storageError}</p>}
      {status === 'partial' && <p className="body-progress-alert" role="status">{stored.error} Valid entries are shown, but changes are paused to avoid replacing the original stored data.</p>}
      {['invalid', 'invalid-json', 'unsupported-version', 'unavailable'].includes(status) && <p className="body-progress-alert" role="alert">{stored.error} The original stored data has not been overwritten.</p>}

      {formOpen && canWrite && <BodyMeasurementForm entry={editingEntry} onCancel={() => { setFormOpen(false); setEditingEntry(null) }} onSave={saveEntry} />}
      {!entries.length ? <BodyProgressEmptyState disabled={!canWrite} onLog={canWrite ? openCreate : null} /> : (
        <>
          <BodyProgressOverview overview={overview} />
          <BodyProgressChart chartId="body-weight-chart" entries={entries} metricKey="weightKg" title="Weight trend" />
          <BodyProgressChart chartId="body-measurement-chart" entries={entries} metricKey={selectedMetric} onMetricChange={setSelectedMetric} showMetricSelect title="Measurement trend" />
        </>
      )}

      <BodyMeasurementHistory disabled={!canWrite} entries={entries} onDelete={deleteEntry} onEdit={openEdit} />
      <p className="body-progress-disclaimer">Measurements are personal records only. Changes do not determine whether body composition or health has changed.</p>
    </div>
  )
}

export default BodyProgressPage
