import { Link } from 'react-router-dom'

function BodyProgressEmptyState({ onLog, disabled = false }) {
  return (
    <section className="body-progress-empty" aria-labelledby="body-progress-empty-heading">
      <p className="page__eyebrow">BODY PROGRESS</p>
      <h2 id="body-progress-empty-heading">No measurements recorded yet.</h2>
      <p>Log your first body weight or measurement to start building a personal record over time.</p>
      {onLog ? <button className="body-progress-button body-progress-button--primary" onClick={onLog} type="button">Log measurements</button> : <p>{disabled ? 'Body progress storage needs attention before a new entry can be saved.' : <Link to="/body-progress">Start tracking</Link>}</p>}
    </section>
  )
}

export default BodyProgressEmptyState
