import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import WorkoutPage from './pages/WorkoutPage.jsx'
import RoutinePage from './pages/RoutinePage.jsx'
import RoutineDayPage from './pages/RoutineDayPage.jsx'
import ProgressPage from './pages/ProgressPage.jsx'
import CoachPage from './pages/CoachPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import ExerciseLibraryPage from './pages/ExerciseLibraryPage.jsx'
import ExerciseDetailPage from './pages/ExerciseDetailPage.jsx'
import ExercisePerformancePage from './pages/ExercisePerformancePage.jsx'
import ActiveWorkoutPage from './pages/ActiveWorkoutPage.jsx'
import WorkoutSummaryPage from './pages/WorkoutSummaryPage.jsx'
import WorkoutHistoryPage from './pages/WorkoutHistoryPage.jsx'
import RecordsPage from './pages/RecordsPage.jsx'
import BodyProgressPage from './pages/BodyProgressPage.jsx'
import WorkoutCalendarPage from './pages/WorkoutCalendarPage.jsx'
import WorkoutInsightsPage from './pages/WorkoutInsightsPage.jsx'
import WorkoutTemplatesPage from './pages/WorkoutTemplatesPage.jsx'
import FitnessAssistantPage from './pages/FitnessAssistantPage.jsx'

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<AppLayout />}>
    <Route index element={<HomePage />} />
    <Route path="workout" element={<WorkoutPage />} />
    <Route path="workout/active" element={<ActiveWorkoutPage />} />
    <Route path="workout/summary/:sessionId" element={<WorkoutSummaryPage />} />
    <Route path="routine" element={<RoutinePage />} />
    <Route path="routine/:dayId" element={<RoutineDayPage />} />
    <Route path="progress" element={<ProgressPage />} />
    <Route path="progress/history" element={<WorkoutHistoryPage />} />
    <Route path="records" element={<RecordsPage />} />
    <Route path="body-progress" element={<BodyProgressPage />} />
    <Route path="workout-calendar" element={<WorkoutCalendarPage />} />
    <Route path="insights" element={<WorkoutInsightsPage />} />
    <Route path="workout-templates" element={<WorkoutTemplatesPage />} />
    <Route path="assistant" element={<FitnessAssistantPage />} />
    <Route path="coach" element={<CoachPage />} />
    <Route path="settings" element={<SettingsPage />} />
    <Route path="exercises" element={<ExerciseLibraryPage />} />
    <Route path="exercises/:exerciseId" element={<ExerciseDetailPage />} />
    <Route path="exercises/:exerciseId/performance" element={<ExercisePerformancePage />} />
  </Route>,
))

function App() {
  return <RouterProvider router={router} />
}

export default App
