import { useState } from 'react'
import { RotateCcw, Save } from 'lucide-react'
import { DEFAULT_PROGRESSION_SETTINGS, readProgressionSettings, saveProgressionSettings, validateProgressionSettings } from '../utils/progression.js'
import '../styles/progression.css'
import DataBackupPanel from '../components/settings/DataBackupPanel.jsx'
import '../styles/finalFeatures.css'

function SettingsPage() {
  const [initial] = useState(readProgressionSettings)
  const [draft, setDraft] = useState(() => ({ ...initial.settings }))
  const [message, setMessage] = useState(initial.invalidStoredValue
    ? 'Saved progression settings could not be read. Defaults are shown; they will be stored only if you choose Save settings.'
    : initial.error === 'storage-unavailable' ? 'Progression settings are unavailable in this browser. Actual workout logging is unaffected.' : '')
  const [messageIsError, setMessageIsError] = useState(Boolean(initial.error))
  const validationMessage = !Number.isInteger(draft.minReps) || draft.minReps < 1 || draft.minReps > 100
    ? 'Minimum repetitions must be a whole number from 1 to 100.'
    : !Number.isInteger(draft.maxReps) || draft.maxReps < 1 || draft.maxReps > 100
      ? 'Maximum repetitions must be a whole number from 1 to 100.'
      : draft.minReps > draft.maxReps
        ? 'Minimum repetitions cannot exceed maximum repetitions.'
        : !Number.isFinite(draft.upperBodyIncrementKg) || draft.upperBodyIncrementKg <= 0 || draft.upperBodyIncrementKg > 50
          ? 'Upper-body increment must be greater than 0 and no more than 50 kg.'
          : !Number.isFinite(draft.lowerBodyIncrementKg) || draft.lowerBodyIncrementKg <= 0 || draft.lowerBodyIncrementKg > 50
            ? 'Lower-body increment must be greater than 0 and no more than 50 kg.'
            : !Number.isInteger(draft.minimumValidSessions) || draft.minimumValidSessions < 1 || draft.minimumValidSessions > 3
              ? 'Minimum qualifying sessions must be from 1 to 3.'
              : null

  function updateNumber(key, value) {
    setDraft((current) => ({ ...current, [key]: value === '' ? Number.NaN : Number(value) }))
    setMessage('')
  }

  function save(event) {
    event.preventDefault()
    if (!validateProgressionSettings(draft)) {
      setMessage(validationMessage ?? 'Review the progression settings and try again.')
      setMessageIsError(true)
      return
    }
    const result = saveProgressionSettings(draft)
    setMessage(result.ok ? 'Progression settings saved on this device.' : 'Settings could not be saved. Your current workout and history are unchanged.')
    setMessageIsError(!result.ok)
  }

  function resetDefaults() {
    setDraft({ ...DEFAULT_PROGRESSION_SETTINGS })
    setMessage('Defaults loaded in this form. Choose Save settings to apply them.')
    setMessageIsError(false)
  }

  return (
    <div className="page settings-page">
      <header className="page__header">
        <p className="page__eyebrow">PREFERENCES</p>
        <h1>Settings</h1>
        <p className="page__description">Make FORGE work your way.</p>
      </header>
      <section className="progression-settings" aria-labelledby="progression-settings-heading">
        <div className="progression-settings__heading"><p className="page__eyebrow">TRAINING PREFERENCES</p><h2 id="progression-settings-heading">Progression targets</h2><p>These are conservative app defaults for optional suggestions, not universal training prescriptions. You choose whether to use each target.</p></div>
        <form onSubmit={save}>
          <label className="progression-settings__toggle"><span><strong>Show progression suggestions</strong><small>Turn off to hide rule-based targets throughout FORGE.</small></span><input checked={draft.recommendationsEnabled} onChange={(event) => { setDraft((current) => ({ ...current, recommendationsEnabled: event.target.checked })); setMessage('') }} type="checkbox" /></label>
          <div className="progression-settings__fields">
            <label><span>Minimum repetitions</span><input aria-label="Minimum target repetitions" max="100" min="1" onChange={(event) => updateNumber('minReps', event.target.value)} step="1" type="number" value={Number.isNaN(draft.minReps) ? '' : draft.minReps} /></label>
            <label><span>Maximum repetitions</span><input aria-label="Maximum target repetitions" max="100" min="1" onChange={(event) => updateNumber('maxReps', event.target.value)} step="1" type="number" value={Number.isNaN(draft.maxReps) ? '' : draft.maxReps} /></label>
            <label><span>Upper-body / other increment (kg)</span><input aria-label="Upper-body and other load increment in kilograms" max="50" min="0.1" onChange={(event) => updateNumber('upperBodyIncrementKg', event.target.value)} step="0.1" type="number" value={Number.isNaN(draft.upperBodyIncrementKg) ? '' : draft.upperBodyIncrementKg} /></label>
            <label><span>Lower-body increment (kg)</span><input aria-label="Lower-body load increment in kilograms" max="50" min="0.1" onChange={(event) => updateNumber('lowerBodyIncrementKg', event.target.value)} step="0.1" type="number" value={Number.isNaN(draft.lowerBodyIncrementKg) ? '' : draft.lowerBodyIncrementKg} /></label>
            <label><span>Minimum qualifying sessions</span><input aria-label="Minimum qualifying completed sessions" max="3" min="1" onChange={(event) => updateNumber('minimumValidSessions', event.target.value)} step="1" type="number" value={Number.isNaN(draft.minimumValidSessions) ? '' : draft.minimumValidSessions} /></label>
          </div>
          <p className="progression-settings__defaults">Defaults: 8–12 reps, 2.5 kg upper-body increment, 5 kg lower-body increment, and one qualifying completed session. The routine's planned set count is used for each exercise.</p>
          {message && <p className={messageIsError ? 'progression-settings__message is-error' : 'progression-settings__message'} role={messageIsError ? 'alert' : 'status'}>{message}</p>}
          {validationMessage && !messageIsError && <p className="progression-settings__validation" role="status">{validationMessage}</p>}
          <div className="progression-settings__actions"><button className="progression-settings__save" type="submit"><Save aria-hidden="true" /> Save settings</button><button className="progression-settings__reset" onClick={resetDefaults} type="button"><RotateCcw aria-hidden="true" /> Reset defaults</button></div>
        </form>
      </section>
      <DataBackupPanel />
    </div>
  )
}

export default SettingsPage
