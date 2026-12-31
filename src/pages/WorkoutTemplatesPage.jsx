import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import RoutineExerciseSelector from '../components/routine/RoutineExerciseSelector.jsx'
import ExerciseImage from '../components/common/ExerciseImage.jsx'
import { getExerciseById } from '../utils/exercises.js'
import { createWorkoutTemplate, deleteWorkoutTemplate, readWorkoutTemplates, startWorkoutFromTemplate, updateWorkoutTemplate } from '../utils/workoutTemplates.js'

function WorkoutTemplatesPage() {
  const navigate = useNavigate()
  const [stored, setStored] = useState(readWorkoutTemplates)
  const [draft, setDraft] = useState(null)
  const [selecting, setSelecting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const canWrite = ['missing', 'valid'].includes(stored.status)

  function beginCreate() {
    setDraft({ id: null, name: '', description: '', exercises: [] })
    setError('')
    setMessage('')
  }

  function beginEdit(template) {
    setDraft({ ...template, exercises: template.exercises.map((item) => ({ ...item })) })
    setError('')
    setMessage('')
  }

  function updateExercise(index, field, value) {
    setDraft((current) => ({ ...current, exercises: current.exercises.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item) }))
  }

  function moveExercise(index, direction) {
    const nextIndex = index + direction
    if (!draft || nextIndex < 0 || nextIndex >= draft.exercises.length) return
    setDraft((current) => {
      const exercises = current.exercises.slice()
      ;[exercises[index], exercises[nextIndex]] = [exercises[nextIndex], exercises[index]]
      return { ...current, exercises }
    })
  }

  function saveTemplate(event) {
    event.preventDefault()
    const data = { name: draft.name, description: draft.description, exercises: draft.exercises }
    const result = draft.id ? updateWorkoutTemplate(draft.id, data) : createWorkoutTemplate(data)
    if (!result.ok) { setError(result.error); return }
    setStored({ status: 'valid', templates: result.templates, error: null })
    setDraft(null)
    setSelecting(false)
    setError('')
    setMessage(draft.id ? 'Template updated.' : 'Template saved.')
  }

  function removeTemplate(template) {
    if (!window.confirm(`Delete the “${template.name}” template?`)) return
    const result = deleteWorkoutTemplate(template.id)
    if (!result.ok) { setError(result.error); return }
    setStored({ status: 'valid', templates: result.templates, error: null })
    setMessage('Template deleted.')
  }

  function startTemplate(template) {
    const result = startWorkoutFromTemplate(template)
    if (!result.ok) { setError(result.error === 'invalid-template' ? 'This template needs valid exercises before it can start.' : 'A workout could not be started on this device.') ; return }
    setMessage(result.created === false ? 'An active workout already exists. Resuming it.' : '')
    navigate('/workout/active')
  }

  return (
    <div className="templates-page">
      <header className="page__header templates-page__header">
        <Link className="templates-back" to="/workout"><ArrowLeft aria-hidden="true" /> Workout</Link>
        <p className="page__eyebrow">YOUR TRAINING</p>
        <h1>Workout templates</h1>
        <p className="page__description">Save reusable exercise lineups for future sessions.</p>
        {canWrite && !draft && <button className="template-button template-button--primary" onClick={beginCreate} type="button"><Plus aria-hidden="true" /> Create template</button>}
      </header>
      {message && <p className="template-message" role="status">{message}</p>}
      {error && <p className="template-message is-error" role="alert">{error}</p>}
      {stored.status !== 'missing' && stored.status !== 'valid' && <p className="template-message is-error" role="status">{stored.error} Templates remain unchanged until storage is valid.</p>}

      {draft && canWrite && <form className="template-editor" onSubmit={saveTemplate}>
        <div className="template-editor__heading"><div><p className="page__eyebrow">TEMPLATE EDITOR</p><h2>{draft.id ? 'Edit template' : 'New template'}</h2></div><button className="template-button template-button--quiet" onClick={() => { setDraft(null); setSelecting(false); setError('') }} type="button">Cancel</button></div>
        <div className="template-editor__fields"><label>Template name<input maxLength={60} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} required value={draft.name} /></label><label>Description <span>(optional)</span><textarea maxLength={300} onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))} rows={2} value={draft.description} /></label></div>
        <div className="template-exercise-heading"><h3>Exercises <span>{draft.exercises.length}</span></h3><button className="template-button template-button--quiet" onClick={() => setSelecting(true)} type="button"><Plus aria-hidden="true" /> Add exercises</button></div>
        {draft.exercises.length ? <ol className="template-exercise-list">{draft.exercises.map((item, index) => {
          const exercise = getExerciseById(item.exerciseId)
          if (!exercise) return null
          return <li key={exercise.id}><ExerciseImage className="template-exercise-list__image" exercise={exercise} /><div className="template-exercise-list__content"><h4>{exercise.name}</h4><div className="template-exercise-list__numbers"><label>Sets<input aria-label={`Planned sets for ${exercise.name}`} max="20" min="1" onChange={(event) => updateExercise(index, 'plannedSets', Number(event.target.value))} step="1" type="number" value={item.plannedSets} /></label><label>Reps <span>(optional)</span><input aria-label={`Planned repetitions for ${exercise.name}`} max="100" min="1" onChange={(event) => updateExercise(index, 'plannedReps', event.target.value === '' ? null : Number(event.target.value))} placeholder="—" step="1" type="number" value={item.plannedReps ?? ''} /></label></div></div><div className="template-exercise-list__actions"><button aria-label={`Move ${exercise.name} up`} disabled={index === 0} onClick={() => moveExercise(index, -1)} type="button"><ArrowUp aria-hidden="true" /></button><button aria-label={`Move ${exercise.name} down`} disabled={index === draft.exercises.length - 1} onClick={() => moveExercise(index, 1)} type="button"><ArrowDown aria-hidden="true" /></button><button aria-label={`Remove ${exercise.name}`} onClick={() => setDraft((current) => ({ ...current, exercises: current.exercises.filter((entry) => entry.exerciseId !== exercise.id) }))} type="button"><Trash2 aria-hidden="true" /></button></div></li>
        })}</ol> : <p className="template-editor__empty">Add at least one exercise to save this template.</p>}
        {selecting && <RoutineExerciseSelector existingExerciseIds={draft.exercises.map((item) => item.exerciseId)} onCancel={() => setSelecting(false)} onConfirm={(ids) => { setDraft((current) => ({ ...current, exercises: [...current.exercises, ...ids.map((exerciseId) => ({ exerciseId, plannedSets: 3, plannedReps: null }))] })); setSelecting(false) }} />}
        <button className="template-button template-button--primary" disabled={!draft.exercises.length} type="submit"><Save aria-hidden="true" /> Save template</button>
      </form>}

      {!draft && <section className="template-list" aria-label="Saved workout templates">{stored.templates.length ? stored.templates.map((template) => <article className="template-card" key={template.id}><div className="template-card__head"><div><p className="page__eyebrow">{template.exercises.length} {template.exercises.length === 1 ? 'EXERCISE' : 'EXERCISES'}</p><h2>{template.name}</h2></div><span>{template.exercises.reduce((total, item) => total + item.plannedSets, 0)} planned sets</span></div>{template.description && <p className="template-card__description">{template.description}</p>}<ol>{template.exercises.map((item) => <li key={item.exerciseId}>{getExerciseById(item.exerciseId)?.name ?? 'Unavailable exercise'}<span>{item.plannedSets} sets{item.plannedReps ? ` · ${item.plannedReps} reps` : ''}</span></li>)}</ol><div className="template-card__actions"><button className="template-button template-button--primary" onClick={() => startTemplate(template)} type="button">Start workout</button><button className="template-button template-button--quiet" onClick={() => beginEdit(template)} type="button">Edit</button><button aria-label={`Delete ${template.name} template`} className="template-button template-button--quiet" onClick={() => removeTemplate(template)} type="button">Delete</button></div></article>) : <section className="template-empty"><h2>No workout templates yet.</h2><p>Create a template from your exercise library. Templates remain separate from your weekly routine.</p>{canWrite && <button className="template-button template-button--primary" onClick={beginCreate} type="button"><Plus aria-hidden="true" /> Create template</button>}</section>}</section>}
    </div>
  )
}

export default WorkoutTemplatesPage
