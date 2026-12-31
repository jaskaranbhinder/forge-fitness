import { useState } from 'react'
import { ArrowLeft, Send, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { FITNESS_ASSISTANT_QUICK_PROMPTS, respondToFitnessPrompt } from '../utils/fitnessAssistant.js'
import '../styles/finalFeatures.css'

function FitnessAssistantPage() {
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  function ask(prompt) {
    const answer = respondToFitnessPrompt(prompt)
    setMessages((current) => [...current, { id: `${Date.now()}-${current.length}`, prompt, answer }])
    setDraft('')
  }
  return (
    <div className="final-feature-page assistant-page">
      <header className="page__header"><Link className="final-feature-back" to="/progress"><ArrowLeft aria-hidden="true" /> Progress</Link><p className="page__eyebrow">LOCAL TRAINING ASSISTANT</p><h1>Fitness assistant</h1><p className="page__description">Ask about data already saved on this device.</p></header>
      <section className="assistant-notice"><Sparkles aria-hidden="true" /><p>This is a deterministic local assistant, not an external AI service. It does not send your data over the network.</p></section>
      <section className="assistant-chat" aria-label="Assistant conversation">
        {!messages.length && <div className="assistant-chat__welcome"><h2>What would you like to review?</h2><p>Try a quick prompt or ask about workouts, consistency, records, body measurements, or volume.</p></div>}
        {messages.map((message) => <article className="assistant-exchange" key={message.id}><p className="assistant-exchange__question">{message.prompt}</p><p className="assistant-exchange__answer">{message.answer}</p></article>)}
      </section>
      <section className="assistant-prompts" aria-label="Quick prompts">{FITNESS_ASSISTANT_QUICK_PROMPTS.map((item) => <button key={item.label} onClick={() => ask(item.prompt)} type="button">{item.label}</button>)}</section>
      <form className="assistant-input" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) ask(draft.trim()) }}><label className="final-feature-sr-only" htmlFor="assistant-question">Ask about your FORGE data</label><input autoComplete="off" id="assistant-question" onChange={(event) => setDraft(event.target.value)} placeholder="Ask about your training" value={draft} /><button aria-label="Send question" disabled={!draft.trim()} type="submit"><Send aria-hidden="true" /></button></form>
    </div>
  )
}

export default FitnessAssistantPage
