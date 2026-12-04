import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import FullPageLoader from '@/components/FullPageLoader'
import { apiClient } from '@/services'

// Routes reachable without an authenticated user.
const PUBLIC_PATHS = ['/', '/login', '/signup', '/signin', '/activate']

export type UserRole = 'ADMIN' | 'EBOARD_MEMBER' | 'ADOAA' | 'DOAA'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  isActive: boolean
  societyId?: string | null
  society?: { id: string; name: string } | null
}

interface AuthContextProps {
  user: AuthUser | null
  isLoggedIn: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextProps>({
  user: null,
  isLoggedIn: false,
  isLoading: true,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
})

interface AuthContextProviderProps {
  children: React.ReactNode
}

export const AuthContextProvider = (props: AuthContextProviderProps) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const navigate = useNavigate()

  const fetchCurrentUser = useCallback(async () => {
    try {
      const response = await apiClient.get<{ user: AuthUser }>('/auth/me')
      setUser(response.user)
    } catch (error) {
      console.error('Failed to fetch current user:', error)
      setUser(null)
    }
  }, [])

  useEffect(() => {
    const initAuth = async () => {
      setIsLoading(true)
      await fetchCurrentUser()
      setIsLoading(false)
    }
    initAuth()
  }, [fetchCurrentUser])

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      const currentPath = window.location.pathname
      // Don't redirect if user has local session auth (no-backend mode)
      const hasLocalAuth =
        typeof window !== 'undefined' &&
        sessionStorage.getItem('student_auth')
      const isPublicPath = PUBLIC_PATHS.includes(currentPath)
      if (!isPublicPath && !hasLocalAuth) {
        navigate({ to: '/signin' })
      }
    }
  }, [isLoading, user, navigate])

  const login = async (email: string, password: string) => {
    const response = await apiClient.post<{ user: AuthUser }>('/auth/login', {
      email,
      password,
    })
    setUser(response.user)
  }

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout')
    } catch (error) {
      console.error('Logout error:', error)
    }
    setUser(null)
    navigate({ to: '/signin' })
  }

  const refreshUser = async () => {
    await fetchCurrentUser()
  }

  if (isLoading) {
    return <FullPageLoader />
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
      }}
    >
      {props.children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  // if (!context) {
  //   throw new Error('useAuth must be used within an AuthContextProvider')
  // }

  return context
}

export default AuthContext
