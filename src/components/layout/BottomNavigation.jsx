import { NavLink, useLocation } from 'react-router-dom'
import { primaryNavigation } from './navigationItems.js'

function BottomNavigation() {
  const location = useLocation()

  return (
    <nav className="bottom-navigation" aria-label="Primary navigation">
      {primaryNavigation.map(({ label, mobileLabel, to, icon: Icon, end, activePaths = [] }) => (
        <NavLink
          className={({ isActive }) => {
            const isAdditionalPathActive = activePaths.some((path) => (
              location.pathname === path || location.pathname.startsWith(`${path}/`)
            ))
            return `bottom-navigation__link${isActive || isAdditionalPathActive ? ' is-active' : ''}`
          }}
          end={end}
          key={to}
          to={to}
          aria-label={label}
        >
          <Icon className="bottom-navigation__icon" aria-hidden="true" />
          <span>{mobileLabel}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default BottomNavigation
