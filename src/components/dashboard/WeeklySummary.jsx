import { Dumbbell, Layers3, Scale } from 'lucide-react'

function WeeklySummary({ completedWorkouts = 0, completedSets = 0, totalVolume = 0 }) {
  const metrics = [
    { label: 'Workouts', value: completedWorkouts, icon: Dumbbell },
    { label: 'Sets', value: completedSets, icon: Layers3 },
    { label: 'Volume', value: `${totalVolume} kg`, icon: Scale },
  ]

  return (
    <section className="dashboard-section summary-section" aria-labelledby="weekly-summary-heading">
      <h2 className="dashboard-eyebrow" id="weekly-summary-heading">THIS WEEK</h2>
      <dl className="summary-grid">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div className="summary-card" key={label}>
            <dt>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default WeeklySummary
