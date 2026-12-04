import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { apiClient } from '@/services/api.client'
import { errMsg } from '../data/api'
import { getStoredAuth, setStoredAuth } from '../data/auth'
import { useState } from 'react'
import { toast } from 'sonner'
import { hostelsForGender } from '../data/hostels'
import type { SignupGender } from '../data/hostels'

export const Route = createFileRoute('/login')({
  component: SignupPage,
})

const GRADUATION_YEARS = ['2025', '2026', '2027', '2028', '2029', '2030']

type Gender = SignupGender | null

function SignupPage() {
  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [hostel, setHostel] = useState('')
  const [yearOfGraduation, setYearOfGraduation] = useState('')
  const [gender, setGender] = useState<Gender>(null)
  const [hostelOpen, setHostelOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const navigate = useNavigate()
  const [yearOpen, setYearOpen] = useState(false)

  const hostelOptions = hostelsForGender(gender)

  const selectGender = (next: Gender) => {
    setGender(next)
    // Drop a hostel that isn't offered for the newly selected gender.
    if (hostel && !hostelsForGender(next).includes(hostel)) {
      setHostel('')
      toast.info('Please choose a hostel for the selected gender')
    }
  }

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault()

    if (
      !fullName.trim() ||
      !phoneNumber.trim() ||
      !hostel ||
      !yearOfGraduation ||
      !gender
    ) {
      toast.error('Please fill in all required fields')
      return
    }

    if (!/^\+?[0-9][0-9 -]{8,14}$/.test(phoneNumber.trim())) {
      toast.error('Please enter a valid phone number')
      return
    }

    // Accounts are created by a General Secretary / Faculty President (activation link),
    // so this page completes the signed-in member's profile.
    const auth = getStoredAuth()
    if (!auth) {
      toast.error('Sign in (or open your activation link) first, then complete your profile here.')
      navigate({ to: '/signin' })
      return
    }
    setSaving(true)
    try {
      const res = await apiClient.patch<{ user: { name: string; avatar: string } }>('/auth/profile', {
        name: fullName.trim(),
        phone: phoneNumber.trim(),
        hostel,
        graduationYear: Number(yearOfGraduation),
        gender,
      })
      setStoredAuth({ ...auth, name: res.user.name, shortName: res.user.name.split(/\s+/)[0] || res.user.name })
      toast.success('Profile saved')
      navigate({ to: '/dashboard', search: { tab: 'overview', society: null } })
    } catch (err) {
      toast.error(errMsg(err, 'Could not save your profile'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="signup-page-root">
      <style>{signupStyles}</style>

      {/* Top navbar */}
      <nav className="signup-navbar">
        <div className="ti-logo">
          <span>ti</span>
        </div>
      </nav>

      {/* Signup form */}
      <main className="signup-main">
        <h1 className="signup-title">Member Signup</h1>

        <form onSubmit={handleCompleteProfile} className="signup-form">
          <div className="signup-form-grid">
            {/* Left column */}
            <div className="signup-form-col">
              <div className="signup-field">
                <label className="signup-label">
                  Full Name<span className="required">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Text Box"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="signup-input"
                />
              </div>

              <div className="signup-field">
                <label className="signup-label">
                  Hostel<span className="required">*</span>
                </label>
                <div className="signup-select-wrapper">
                  <button
                    type="button"
                    className="signup-select"
                    disabled={!gender}
                    onClick={() => {
                      setHostelOpen(!hostelOpen)
                      setYearOpen(false)
                    }}
                  >
                    <span className={hostel ? 'selected-value' : 'placeholder-value'}>
                      {hostel || (gender ? 'Select hostel' : 'Select gender first')}
                    </span>
                    <svg
                      className={`select-chevron ${hostelOpen ? 'open' : ''}`}
                      width="12"
                      height="8"
                      viewBox="0 0 12 8"
                      fill="none"
                    >
                      <path
                        d="M1 1.5L6 6.5L11 1.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  {hostelOpen && (
                    <div className="signup-dropdown">
                      {hostelOptions.map((h) => (
                        <button
                          key={h}
                          type="button"
                          className={`signup-dropdown-item ${hostel === h ? 'active' : ''}`}
                          onClick={() => {
                            setHostel(h)
                            setHostelOpen(false)
                          }}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="signup-field">
                <label className="signup-label">
                  Gender<span className="required">*</span>
                </label>
                <div className="gender-group">
                  <button
                    type="button"
                    className={`gender-btn ${gender === 'male' ? 'active' : ''}`}
                    onClick={() => selectGender('male')}
                  >
                    <span className="gender-icon">♂</span> Male
                  </button>
                  <button
                    type="button"
                    className={`gender-btn ${gender === 'female' ? 'active' : ''}`}
                    onClick={() => selectGender('female')}
                  >
                    <span className="gender-icon">♀</span> Female
                  </button>
                  <button
                    type="button"
                    className={`gender-btn ${gender === 'other' ? 'active' : ''}`}
                    onClick={() => selectGender('other')}
                  >
                    Other
                  </button>
                </div>
              </div>
            </div>

            {/* Right column */}
            <div className="signup-form-col">
              <div className="signup-field">
                <label className="signup-label">
                  Phone Number<span className="required">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="Text Box"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="signup-input"
                />
              </div>

              <div className="signup-field">
                <label className="signup-label">
                  Year of Graduation<span className="required">*</span>
                </label>
                <div className="signup-select-wrapper">
                  <button
                    type="button"
                    className="signup-select"
                    onClick={() => {
                      setYearOpen(!yearOpen)
                      setHostelOpen(false)
                    }}
                  >
                    <span className={yearOfGraduation ? 'selected-value' : 'placeholder-value'}>
                      {yearOfGraduation || 'Drop Down'}
                    </span>
                    <svg
                      className={`select-chevron ${yearOpen ? 'open' : ''}`}
                      width="12"
                      height="8"
                      viewBox="0 0 12 8"
                      fill="none"
                    >
                      <path
                        d="M1 1.5L6 6.5L11 1.5"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  {yearOpen && (
                    <div className="signup-dropdown">
                      {GRADUATION_YEARS.map((y) => (
                        <button
                          key={y}
                          type="button"
                          className={`signup-dropdown-item ${yearOfGraduation === y ? 'active' : ''}`}
                          onClick={() => {
                            setYearOfGraduation(y)
                            setYearOpen(false)
                          }}
                        >
                          {y}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="signup-field submit-field">
                <button
                  type="submit"
                  className="complete-profile-btn"
                  disabled={saving}
                >
                  {saving ? 'Saving…' : 'Complete Profile'}
                </button>
              </div>
            </div>
          </div>
        </form>

        <p className="signup-signin-link">
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
      </main>
    </div>
  )
}

const signupStyles = `
  .signup-page-root {
    min-height: 100vh;
    background-color: #f5f5f5;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  }

  /* ─── Navbar ─── */
  .signup-navbar {
    display: flex;
    align-items: center;
    padding: 16px 32px;
    background: #ffffff;
    border-bottom: 1px solid #e8e8e8;
  }

  .ti-logo {
    width: 48px;
    height: 48px;
    background-color: #3d1111;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .ti-logo span {
    color: #ffffff;
    font-weight: 700;
    font-size: 18px;
    letter-spacing: -0.5px;
  }

  /* ─── Main Content ─── */
  .signup-main {
    max-width: 960px;
    margin: 0 auto;
    padding: 48px 32px 64px;
  }

  .signup-title {
    font-size: 36px;
    font-weight: 800;
    color: #1a1a1a;
    margin: 0 0 40px 0;
    letter-spacing: -0.5px;
  }

  /* ─── Form Grid ─── */
  .signup-form-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px 48px;
  }

  @media (max-width: 700px) {
    .signup-form-grid {
      grid-template-columns: 1fr;
      gap: 24px;
    }
  }

  .signup-form-col {
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .signup-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .signup-label {
    font-size: 14px;
    font-weight: 700;
    color: #1a1a1a;
  }

  .required {
    color: #cc0000;
    margin-left: 1px;
  }

  .signup-input {
    width: 100%;
    padding: 14px 16px;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    font-size: 14px;
    color: #1a1a1a;
    background: #ffffff;
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
    box-sizing: border-box;
  }

  .signup-input:focus {
    border-color: #3d1111;
    box-shadow: 0 0 0 3px rgba(61, 17, 17, 0.08);
  }

  .signup-input::placeholder {
    color: #b0b0b0;
  }

  /* ─── Custom Select / Dropdown ─── */
  .signup-select-wrapper {
    position: relative;
  }

  .signup-select {
    width: 100%;
    padding: 14px 16px;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    font-size: 14px;
    background: #ffffff;
    outline: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: space-between;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
    text-align: left;
  }

  .signup-select:focus {
    border-color: #3d1111;
    box-shadow: 0 0 0 3px rgba(61, 17, 17, 0.08);
  }

  .placeholder-value {
    color: #b0b0b0;
  }

  .selected-value {
    color: #1a1a1a;
  }

  .select-chevron {
    color: #999999;
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }

  .select-chevron.open {
    transform: rotate(180deg);
  }

  .signup-dropdown {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    right: 0;
    background: #ffffff;
    border: 1px solid #e0e0e0;
    border-radius: 10px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
    z-index: 50;
    max-height: 200px;
    overflow-y: auto;
    animation: dropdownFadeIn 0.15s ease;
  }

  @keyframes dropdownFadeIn {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .signup-dropdown-item {
    width: 100%;
    padding: 10px 16px;
    border: none;
    background: none;
    font-size: 14px;
    color: #1a1a1a;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .signup-dropdown-item:first-child {
    border-radius: 10px 10px 0 0;
  }

  .signup-dropdown-item:last-child {
    border-radius: 0 0 10px 10px;
  }

  .signup-dropdown-item:hover {
    background: #f5f5f5;
  }

  .signup-dropdown-item.active {
    background: #f0eded;
    font-weight: 600;
  }

  /* ─── Gender Buttons ─── */
  .gender-group {
    display: flex;
    gap: 12px;
  }

  .gender-btn {
    flex: 1;
    padding: 12px 16px;
    border: 1px solid #e0e0e0;
    border-radius: 24px;
    background: #ffffff;
    font-size: 14px;
    color: #666666;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    font-weight: 500;
  }

  .gender-btn:hover {
    border-color: #cccccc;
    background: #fafafa;
  }

  .gender-btn.active {
    border-color: #3d1111;
    background: #faf5f5;
    color: #3d1111;
    font-weight: 600;
  }

  .gender-icon {
    font-size: 15px;
  }

  /* ─── Submit Button ─── */
  .submit-field {
    display: flex;
    align-items: flex-end;
    flex: 1;
  }

  .complete-profile-btn {
    width: 100%;
    padding: 16px 32px;
    background: #1a1a1a;
    color: #ffffff;
    border: none;
    border-radius: 32px;
    font-size: 16px;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease, transform 0.1s ease;
    letter-spacing: 0.2px;
  }

  .complete-profile-btn:hover:not(:disabled) {
    background: #333333;
  }

  .complete-profile-btn:active:not(:disabled) {
    transform: scale(0.98);
  }

  .complete-profile-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .btn-spinner {
    display: inline-block;
    width: 20px;
    height: 20px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-top-color: #ffffff;
    border-radius: 50%;
    animation: spin 0.6s linear infinite;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .signup-signin-link {
    margin: 32px 0 0;
    font-size: 14px;
    color: #666666;
  }

  .signup-signin-link a {
    color: #3d1111;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .signup-select:disabled {
    cursor: not-allowed;
    background: #fafafa;
  }

  /* ─── Scrollbar ─── */
  .signup-dropdown::-webkit-scrollbar {
    width: 6px;
  }

  .signup-dropdown::-webkit-scrollbar-track {
    background: transparent;
  }

  .signup-dropdown::-webkit-scrollbar-thumb {
    background: #d0d0d0;
    border-radius: 3px;
  }
`
