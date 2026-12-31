import { Link } from 'react-router-dom'
import { settingsNavigation } from './navigationItems.js'

function MobileHeader() {
  const SettingsIcon = settingsNavigation.icon

  return (
    <header className="mobile-header">
      <Link className="brand" to="/" aria-label="FORGE home">
        FORGE<span className="brand__mark" aria-hidden="true">.</span>
      </Link>
      <Link
        className="icon-link mobile-header__settings"
        to={settingsNavigation.to}
        aria-label="Settings"
      >
        <SettingsIcon aria-hidden="true" />
      </Link>
    </header>
  )
}

export default MobileHeader
