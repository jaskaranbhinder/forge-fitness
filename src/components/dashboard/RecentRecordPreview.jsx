import { ArrowRight, Award } from 'lucide-react'
import { Link } from 'react-router-dom'

function formatRecordValue(event) {
  if (event.recordType === 'heaviest_external_load') return `${event.value} kg × ${event.repetitions} reps`
  if (event.recordType === 'reps_at_load') return `${event.value} reps at ${event.loadKg === 0 ? 'bodyweight' : `${event.loadKg} kg`}`
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(event.value)} kg session volume`
}

function RecentRecordPreview({ event }) {
  if (!event) {
    return <section className="recent-record-preview recent-record-preview--empty" aria-label="Personal records"><div><p className="page__eyebrow">PERSONAL RECORDS</p><p>Records will build from your completed workouts.</p></div><Link aria-label="Explore personal records and achievements" to="/records"><ArrowRight aria-hidden="true" /></Link></section>
  }
  return (
    <section className="recent-record-preview" aria-label="Most recent broken personal record">
      <div className="recent-record-preview__icon"><Award aria-hidden="true" /></div>
      <div className="recent-record-preview__copy"><p className="page__eyebrow">RECENT RECORD</p><h2>{event.exerciseName}</h2><p>{formatRecordValue(event)} · {new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(new Date(event.finishedAt))}</p></div>
      <Link aria-label="View all personal records and achievements" to="/records"><ArrowRight aria-hidden="true" /></Link>
    </section>
  )
}

export default RecentRecordPreview
