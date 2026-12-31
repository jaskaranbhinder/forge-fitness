import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // Keep local development intact, but do not publish photos with unverified licenses.
  // ExerciseImage already provides the production fallback.
  publicDir: command === 'build' ? false : 'public',
}))
