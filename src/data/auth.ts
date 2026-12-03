import type { ApiRole, AuthUser } from './types'
import { apiClient } from '@/services/api.client'

// ─── Session helpers ───
const SESSION_KEY = 'student_auth'
const TOKEN_KEY = 'student_token'

export function getStoredAuth(): AuthUser | null {
  if (typeof window === 'undefined') return null
  const raw = sessionStorage.getItem(SESSION_KEY)
  if (!raw || !sessionStorage.getItem(TOKEN_KEY)) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function setStoredAuth(user: AuthUser) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user))
}

export function setToken(token: string) {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearStoredAuth() {
  sessionStorage.removeItem(SESSION_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

// ─── Backend login ───
interface LoginResponse {
  token: string
  user: {
    id: string
    name: string
    shortName: string
    email: string
    avatar: string
    role: ApiRole
    isGeneralSecretary: boolean
  }
}

/** Map the backend user onto the shape the existing screens use. */
export function toAuthUser(u: LoginResponse['user']): AuthUser {
  const role =
    u.role === 'STUDENT' ? (u.isGeneralSecretary ? 'gen_sec' : 'member') : 'faculty'
  return {
    id: u.id,
    name: u.name,
    shortName: u.shortName,
    email: u.email,
    avatar: u.avatar || '/anon.jpeg',
    role,
    apiRole: u.role,
  }
}

export async function loginWithApi(email: string, password: string): Promise<AuthUser> {
  const res = await apiClient.post<LoginResponse>('/auth/login', { email, password })
  const user = toAuthUser(res.user)
  setToken(res.token)
  setStoredAuth(user)
  return user
}
