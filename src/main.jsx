import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles/global.css'
import './styles/layout.css'
import './styles/navigation.css'
import './styles/pages.css'
import './styles/routine.css'
import './styles/workout.css'
import './styles/history.css'
import './styles/performance.css'
import './styles/progression.css'
import './styles/records.css'
import './styles/bodyProgress.css'
import './styles/finalFeatures.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
