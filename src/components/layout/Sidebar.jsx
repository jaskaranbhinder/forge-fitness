import { Link, NavLink, useLocation } from 'react-router-dom'
import { primaryNavigation, settingsNavigation } from './navigationItems.js'

function SidebarLink({ item }) {
  const Icon = item.icon
  const location = useLocation()

  return (
    <NavLink
      className={({ isActive }) => {
        const isAdditionalPathActive = item.activePaths?.some((path) => (
          location.pathname === path || location.pathname.startsWith(`${path}/`)
        ))
        return `sidebar__link${isActive || isAdditionalPathActive ? ' is-active' : ''}`
      }}
      end={item.end}
      to={item.to}
    >
      <Icon aria-hidden="true" />
      <span>{item.label}</span>
    </NavLink>
  )
}

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__identity">
        <Link className="brand" to="/" aria-label="FORGE home">
          FORGE<span className="brand__mark" aria-hidden="true">.</span>
        </Link>
        <p className="sidebar__tagline">TRAIN. TRACK. PROGRESS.</p>
      </div>
      <nav className="sidebar__navigation" aria-label="Primary navigation">
        {primaryNavigation.map((item) => <SidebarLink item={item} key={item.to} />)}
      </nav>
      <div className="sidebar__footer">
        <SidebarLink item={settingsNavigation} />
      </div>
    </aside>
  )
}

export default Sidebar
