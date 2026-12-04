import axios from 'axios'
import type { AxiosError } from 'axios'
import { URL as BASE_URL } from '@/config'

// Create axios instance - uses HTTP-only cookies for auth
const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important: Send cookies with requests
  timeout: 60000, // free hosting spins the API down when idle; first request can take ~50s to wake it
})

// Attach the JWT (kept in sessionStorage by data/auth.ts) to every request
axiosInstance.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.sessionStorage.getItem('student_token')
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

// Response interceptor: Handle global errors
axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Handle 401 Unauthorized - redirect to login
    if (error.response?.status === 401) {
      // Only redirect if not already on a public auth page
      if (
        typeof window !== 'undefined' &&
        !['/', '/login', '/signup', '/signin', '/activate'].includes(
          window.location.pathname,
        )
      ) {
        window.sessionStorage.removeItem('student_auth')
        window.sessionStorage.removeItem('student_token')
        window.location.href = '/signin'
      }
    }
    return Promise.reject(error)
  },
)

// Wrapper object for cleaner usage
export const apiClient = {
  get: <T>(url: string, config?: object) =>
    axiosInstance.get<T>(url, config).then((res) => res.data),

  post: <T>(url: string, data?: any, config?: object) =>
    axiosInstance.post<T>(url, data, config).then((res) => res.data),

  patch: <T>(url: string, data?: any, config?: object) =>
    axiosInstance.patch<T>(url, data, config).then((res) => res.data),

  put: <T>(url: string, data?: any, config?: object) =>
    axiosInstance.put<T>(url, data, config).then((res) => res.data),

  delete: <T>(url: string, config?: object) =>
    axiosInstance.delete<T>(url, config).then((res) => res.data),
}
