// Central API base URL used across the app.
// Priority: VITE_API_URL env var > localhost for dev > fallback

const apiUrl = import.meta.env.VITE_API_URL
const isDev = import.meta.env.MODE === 'development'

if (!isDev && !apiUrl) {
  console.warn('WARNING: VITE_API_URL is missing in production!')
}

export const URL = apiUrl ? apiUrl.replace(/\/$/, '') + '/' : 'http://localhost:3001/' // Fallback
