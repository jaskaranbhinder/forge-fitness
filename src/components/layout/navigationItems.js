import { CalendarDays, ChartNoAxesCombined, Dumbbell, House, Settings, Sparkles } from 'lucide-react'

export const primaryNavigation = [
  { label: 'Home', mobileLabel: 'Home', to: '/', icon: House, end: true },
  { label: 'Workout', mobileLabel: 'Workout', to: '/workout', icon: Dumbbell, activePaths: ['/exercises'] },
  { label: 'Routine', mobileLabel: 'Routine', to: '/routine', icon: CalendarDays },
  { label: 'Progress', mobileLabel: 'Progress', to: '/progress', icon: ChartNoAxesCombined, activePaths: ['/body-progress', '/records', '/workout-calendar', '/insights', '/workout-templates', '/assistant'] },
  { label: 'AI Coach', mobileLabel: 'Coach', to: '/coach', icon: Sparkles },
]

export const settingsNavigation = {
  label: 'Settings',
  to: '/settings',
  icon: Settings,
}
