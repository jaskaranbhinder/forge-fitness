import { useState } from 'react'
import { Check, ChevronDown, Pencil, RotateCcw, Sparkles, X } from 'lucide-react'

const statusLabels = {
  increase_load: 'Load increase suggested',
  repeat_load: 'Repeat current load',
  increase_reps: 'Build repetitions',
  manual_review: 'Manual review',
  insufficient_data: 'More set data needed',
  unsupported: 'Specialized progression unavailable',
  disabled: 'Suggestions disabled',
}

function shortDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
}

function ProgressionTargetPanel({ exercise, item, recommendation, entry, onSave, onDismiss, onRemove }) {
  const [editing, setEditing] = useState(false)
  const [formError, setFormError] = useState('')
  const target = entry?.target ?? null
  const isBodyweight = exercise.equipment === 'bodyweight' && recommendation.previousPerformance?.sets?.every((set) => set.weightKg === 0) !== false
  const needsWeight = !isBodyweight && exercise.trackingType === 'weight_reps'

  function beginEdit() {
    setFormError('')
    setEditing(true)
  }

  function submitEdit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const targetMinReps = Number(form.get('targetMinReps'))
    const targetMaxReps = Number(form.get('targetMaxReps'))
    const targetSetCount = Number(form.get('targetSetCount'))
    const rawWeight = form.get('targetWeightKg')
    const targetWeightKg = needsWeight ? Number(rawWeight) : null

    if (!Number.isInteger(targetMinReps) || targetMinReps < 1 || targetMinReps > 100
      || !Number.isInteger(targetMaxReps) || targetMaxReps < targetMinReps || targetMaxReps > 100) {
      setFormError('Enter a valid repetition range from 1 to 100, with minimum no higher than maximum.')
      return
    }
    if (!Number.isInteger(targetSetCount) || targetSetCount < 1 || targetSetCount > 20) {
      setFormError('Target set count must be from 1 to 20. This does not add or remove workout sets.')
      return
    }
    if (needsWeight && (rawWeight === '' || rawWeight === null || !Number.isFinite(targetWeightKg) || targetWeightKg < 0 || targetWeightKg > 1000)) {
      setFormError('Target weight must be a valid value from 0 to 1000 kg.')
      return
    }

    const saved = onSave({
      exerciseId: exercise.id,
      targetWeightKg,
      targetMinReps,
      targetMaxReps,
      targetSetCount,
      source: 'manual',
      acceptedAt: new Date().toISOString(),
      recommendationRulesVersion: recommendation.rulesVersion,
      sourceSessionIds: recommendation.sourceSessionIds,
    })
    if (saved) setEditing(false)
  }

  function acceptSuggestion() {
    if (!recommendation.suggestedTarget) return
    onSave({
      ...recommendation.suggestedTarget,
      exerciseId: exercise.id,
      source: 'suggested',
      acceptedAt: new Date().toISOString(),
      recommendationRulesVersion: recommendation.rulesVersion,
      sourceSessionIds: recommendation.sourceSessionIds,
    })
  }

  return (
    <section className={`progression-panel${target ? ' has-target' : ''}`} aria-label={`Progression target for ${exercise.name}`}>
      <header className="progression-panel__header">
        <div><p className="page__eyebrow">OPTIONAL GUIDANCE</p><h3><Sparkles aria-hidden="true" /> {target ? 'Session target' : statusLabels[recommendation.status]}</h3></div>
        <span className={`progression-confidence progression-confidence--${recommendation.confidence}`}>{target ? target.source === 'manual' ? 'Manual' : 'Accepted' : recommendation.confidence.replaceAll('-', ' ')}</span>
      </header>

      {target ? (
        <div className="progression-panel__saved">
          <p><strong>{target.targetWeightKg === null ? 'Bodyweight' : `${target.targetWeightKg} kg`}</strong><span>{target.targetSetCount} target {target.targetSetCount === 1 ? 'set' : 'sets'} · {target.targetMinReps}–{target.targetMaxReps} reps</span></p>
          <small>Target only. Actual set inputs remain blank or whatever you log manually.</small>
          <div className="progression-panel__actions">
            <button type="button" onClick={beginEdit}><Pencil aria-hidden="true" /> Edit target</button>
            <button type="button" onClick={onRemove}><X aria-hidden="true" /> Remove target</button>
          </div>
        </div>
      ) : recommendation.status === 'disabled' ? (
        <div className="progression-panel__dismissed"><p>Automatic suggestions are off. You can still set a manual target; actual logging remains independent.</p><button type="button" onClick={beginEdit}><Pencil aria-hidden="true" /> Set manual target</button></div>
      ) : entry?.dismissed ? (
        <div className="progression-panel__dismissed"><p>Suggestion hidden for this workout.</p><button type="button" onClick={() => onDismiss(false)}><RotateCcw aria-hidden="true" /> Show suggestion</button></div>
      ) : (
        <>
          {recommendation.previousPerformance && (
            <div className="progression-panel__previous"><span>Previous completed sets · {shortDate(recommendation.previousPerformance.finishedAt)}</span><p>{recommendation.previousPerformance.sets.map((set, index) => <span key={`${set.setNumber}-${index}`}>{set.weightKg} kg × {set.reps}</span>)}</p></div>
          )}
          <p className="progression-panel__explanation">{recommendation.explanation}</p>
          {recommendation.suggestedTarget && <p className="progression-panel__suggestion"><strong>Suggested:</strong> {recommendation.suggestedTarget.targetWeightKg === null ? 'bodyweight' : `${recommendation.suggestedTarget.targetWeightKg} kg`} · {recommendation.suggestedTarget.targetSetCount} sets · {recommendation.suggestedTarget.targetMinReps}–{recommendation.suggestedTarget.targetMaxReps} reps</p>}
          {recommendation.status === 'unsupported' && <p className="progression-panel__explanation">Manual workout logging remains available; specialized progression is not supported here.</p>}
          {recommendation.status !== 'unsupported' && <div className="progression-panel__actions">
            {recommendation.suggestedTarget && <button className="is-primary" type="button" onClick={acceptSuggestion}><Check aria-hidden="true" /> Use suggested target</button>}
            <button type="button" onClick={beginEdit}><Pencil aria-hidden="true" /> {recommendation.suggestedTarget ? 'Adjust target' : 'Set manual target'}</button>
            <button type="button" onClick={() => onDismiss(true)}><X aria-hidden="true" /> Ignore</button>
          </div>}
        </>
      )}

      {editing && (
        <form className="progression-target-form" onSubmit={submitEdit}>
          <div className="progression-target-form__heading"><h4>{target ? 'Edit session target' : 'Set a manual target'}</h4><button aria-label="Cancel target editing" type="button" onClick={() => { setEditing(false); setFormError('') }}>Cancel</button></div>
          {needsWeight && <label>Target weight (kg)<input defaultValue={target?.targetWeightKg ?? recommendation.suggestedTarget?.targetWeightKg ?? recommendation.previousPerformance?.sets?.at(-1)?.weightKg ?? ''} max="1000" min="0" name="targetWeightKg" required step="0.1" type="number" /></label>}
          {!needsWeight && <p className="progression-target-form__bodyweight">No external load target. Logged 0 kg stays separate from this suggestion.</p>}
          <div className="progression-target-form__row">
            <label>Min reps<input defaultValue={target?.targetMinReps ?? recommendation.suggestedTarget?.targetMinReps ?? 8} max="100" min="1" name="targetMinReps" required step="1" type="number" /></label>
            <label>Max reps<input defaultValue={target?.targetMaxReps ?? recommendation.suggestedTarget?.targetMaxReps ?? 12} max="100" min="1" name="targetMaxReps" required step="1" type="number" /></label>
            <label>Target sets<input defaultValue={target?.targetSetCount ?? recommendation.suggestedTarget?.targetSetCount ?? item.plannedSets} max="20" min="1" name="targetSetCount" required step="1" type="number" /></label>
          </div>
          <p className="progression-target-form__note">Target set count is guidance only; it does not add or remove actual workout sets.</p>
          {formError && <p className="workout-error" role="alert">{formError}</p>}
          <div className="progression-panel__actions"><button className="is-primary" type="submit"><Check aria-hidden="true" /> Save target</button><button type="button" onClick={() => { setEditing(false); setFormError('') }}><ChevronDown aria-hidden="true" /> Keep actual logging unchanged</button></div>
        </form>
      )}
    </section>
  )
}

export default ProgressionTargetPanel
