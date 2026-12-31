import { useState } from 'react'
import { Download } from 'lucide-react'
import { downloadForgeBackup } from '../../utils/forgeBackup.js'

function DataBackupPanel() {
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  function exportData() {
    const result = downloadForgeBackup()
    if (!result.ok) {
      setMessage(result.error)
      setIsError(true)
      return
    }
    setMessage(result.warnings.length ? `Backup downloaded. Some invalid datasets were omitted: ${result.warnings.join(' ')}` : 'Backup downloaded with the valid FORGE data available on this device.')
    setIsError(Boolean(result.warnings.length))
  }
  return <section className="final-feature-panel data-backup-panel"><div className="final-feature-panel__heading"><div><p className="page__eyebrow">LOCAL DATA</p><h2>Data backup</h2></div></div><p className="final-feature-muted">Download a JSON copy of your routine, completed workouts, templates, body measurements, and progression settings. No data is uploaded.</p><button className="final-feature-button" onClick={exportData} type="button"><Download aria-hidden="true" /> Export FORGE data</button>{message && <p className={isError ? 'final-feature-message is-error' : 'final-feature-message'} role={isError ? 'alert' : 'status'}>{message}</p>}</section>
}

export default DataBackupPanel
