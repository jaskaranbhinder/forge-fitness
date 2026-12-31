import { ArrowRight, CalendarDays, Lightbulb, MessageCircle, PanelsTopLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

const tools = [
  { to: '/workout-calendar', label: 'Workout calendar', icon: CalendarDays },
  { to: '/insights', label: 'Workout insights', icon: Lightbulb },
  { to: '/workout-templates', label: 'Workout templates', icon: PanelsTopLeft },
  { to: '/assistant', label: 'Local fitness assistant', icon: MessageCircle },
]

function ProgressToolsLinks() {
  return <section className="progress-tools" aria-label="Training tools">{tools.map(({ to, label, icon: Icon }) => <Link key={to} to={to}><Icon aria-hidden="true" /><span>{label}</span><ArrowRight aria-hidden="true" /></Link>)}</section>
}

export default ProgressToolsLinks
