import { Outlet } from 'react-router-dom'
import BottomNavigation from './BottomNavigation.jsx'
import MobileHeader from './MobileHeader.jsx'
import Sidebar from './Sidebar.jsx'

function AppLayout() {
  return (
    <div className="app-layout">
      <MobileHeader />
      <Sidebar />
      <main className="app-layout__main">
        <div className="app-layout__content">
          <Outlet />
        </div>
      </main>
      <BottomNavigation />
    </div>
  )
}

export default AppLayout
