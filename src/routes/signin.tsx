import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { getStoredAuth, loginWithApi } from '../data/auth'
import { errMsg } from '../data/api'
import { MailIcon, LockIcon, ArrowRightIcon } from '../components/icons'
import '../styles/login.css'

export const Route = createFileRoute('/signin')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  // Check if already logged in via sessionStorage
  useEffect(() => {
    if (getStoredAuth()) {
      navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })
    }
  }, [])

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email || !password) {
      toast.error('Please fill in all fields')
      return
    }

    setLoading(true)

    try {
      // Authenticate against the backend; the JWT + user are kept in sessionStorage
      await loginWithApi(email.trim(), password)
      toast.success('Login successful! Redirecting...')
      setEmail('')
      setPassword('')
      navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })
    } catch (error: any) {
      toast.error(
        error?.response?.status === 401
          ? 'Invalid credentials. Access denied.'
          : errMsg(error, 'Unable to sign in'),
      )
    }

    setLoading(false)
  }

  return (
    <div className="lp-root">
      {/* ─── Left Panel: Campus Hero ─── */}
      <div className="lp-hero">
        <img
          src="/thapar.jpg?height=1080&width=1920"
          alt="Thapar Institute Campus"
          className="lp-hero-img"
        />
        <div className="lp-hero-overlay" />
        <div className="lp-hero-content">
          <div className="lp-hero-text">
            <h1 className="lp-hero-title">
              Thapar Society<br />Permissions Portal
            </h1>
            <p className="lp-hero-subtitle">
              Access and manage society permissions, events, and resources for
              the Thapar community
            </p>
            <div className="lp-feature-cards">
              <div className="lp-feature-card">
                <h3 className="lp-feature-title">Quick Access</h3>
                <p className="lp-feature-desc">
                  Streamlined approval process for society events
                </p>
              </div>
              <div className="lp-feature-card">
                <h3 className="lp-feature-title">Resource Management</h3>
                <p className="lp-feature-desc">
                  Book venues, equipment, and manage budgets
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Right Panel: Login Card ─── */}
      <div className="lp-form-panel">
        <div className="lp-card">
          {/* Logo */}
          <div className="lp-logo-wrapper">
            <img
              src="/tietlogo.png"
              alt="Thapar Institute of Engineering & Technology"
              className="lp-tiet-badge"
              width={96}
              height={96}
            />
          </div>

          <h2 className="lp-card-title">Welcome Back</h2>
          <p className="lp-card-subtitle">
            Sign in to access the Thapar Society Permission Portal
          </p>

          <form onSubmit={submitForm} className="lp-form">
            {/* Email Field */}
            <div className="lp-input-group">
              <span className="lp-input-icon"><MailIcon /></span>
              <input
                id="login-email"
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="lp-input"
              />
            </div>

            {/* Password Field */}
            <div className="lp-input-group">
              <span className="lp-input-icon"><LockIcon /></span>
              <input
                id="login-password"
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="lp-input"
              />
            </div>

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              className="lp-submit"
              disabled={loading}
            >
              {loading ? (
                <span className="lp-spinner" />
              ) : (
                <>
                  Sign In
                  <ArrowRightIcon />
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="lp-card-footer">
            <p className="lp-footer-help">
              Contact your administrator if you need help with your account.
            </p>
            <p className="lp-footer-copy">
              © {new Date().getFullYear()} Thapar Institute of Engineering &
              Technology
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
