import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiClient } from '@/services/api.client'

export const Route = createFileRoute('/signup')({
  component: SignupPage,
})

const HOSTELS = [
  'Hostel A', 'Hostel B', 'Hostel C', 'Hostel D',
  'Hostel E', 'Hostel F', 'Hostel G', 'Hostel H',
  'Hostel I', 'Hostel J', 'Hostel K', 'Hostel L',
  'Hostel M', 'Hostel N', 'Hostel O', 'Hostel P',
  'Hostel Q', 'Hostel R',
]

const GRADUATION_YEARS = ['2025', '2026', '2027', '2028', '2029', '2030']

type Gender = 'male' | 'female' | 'other' | null

function SignupPage() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [hostel, setHostel] = useState('')
  const [yearOfGraduation, setYearOfGraduation] = useState('')
  const [gender, setGender] = useState<Gender>(null)
  const [loading, setLoading] = useState(false)

  const [hostelOpen, setHostelOpen] = useState(false)
  const [yearOpen, setYearOpen] = useState(false)

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!fullName || !phoneNumber || !hostel || !yearOfGraduation || !gender) {
      toast.error('Please fill in all required fields')
      return
    }

    setLoading(true)

    try {
      await apiClient.patch('/auth/profile', {
        name: fullName,
        phone: phoneNumber,
        hostel,
        graduationYear: Number(yearOfGraduation),
        gender,
      })
      toast.success('Profile completed! Redirecting...')
      navigate({ to: '/' })
    } catch (error: any) {
      toast.error(
        error.response?.data?.error || 'Something went wrong. Please try again.',
      )
    }

    setLoading(false)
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
        <h1 className="signup-title">Soc Member Signup</h1>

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
                    onClick={() => {
                      setHostelOpen(!hostelOpen)
                      setYearOpen(false)
                    }}
                  >
                    <span className={hostel ? 'selected-value' : 'placeholder-value'}>
                      {hostel || 'Drop Down'}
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
                      {HOSTELS.map((h) => (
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
                    onClick={() => setGender('male')}
                  >
                    <span className="gender-icon">♂</span> Male
                  </button>
                  <button
                    type="button"
                    className={`gender-btn ${gender === 'female' ? 'active' : ''}`}
                    onClick={() => setGender('female')}
                  >
                    <span className="gender-icon">♀</span> Female
                  </button>
                  <button
                    type="button"
                    className={`gender-btn ${gender === 'other' ? 'active' : ''}`}
                    onClick={() => setGender('other')}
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
                  disabled={loading}
                >
                  {loading ? (
                    <span className="btn-spinner" />
                  ) : (
                    'Complete Profile'
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  )
}

const signupStyles = `
  .signup-page-root {
    min-height: 100vh;
    background-color: #f4f4f4;
    font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  }

  .signup-page-root button, .signup-page-root input { font-family: inherit; }

  /* ─── Navbar ─── */
  .signup-navbar {
    display: flex;
    align-items: center;
    padding: 16px 32px;
    background: #ffffff;
    border-bottom: none;
  }

  .ti-logo {
    width: 48px;
    height: 48px;
    background-color: #6b0000;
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
    font-weight: 700;
    color: #111827;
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
    font-weight: 500;
    color: #1a1a1a;
  }

  .required {
    color: #cc0000;
    margin-left: 1px;
  }

  .signup-input {
    width: 100%;
    padding: 14px 16px;
    border: 1px solid transparent;
    border-radius: 10px;
    font-size: 14px;
    color: #1a1a1a;
    background: #ffffff;
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
    box-sizing: border-box;
  }

  .signup-input:focus {
    border-color: #6b0000;
    box-shadow: 0 0 0 3px rgba(107, 0, 0, 0.1);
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
    border: 1px solid transparent;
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
    border-color: #6b0000;
    box-shadow: 0 0 0 3px rgba(107, 0, 0, 0.1);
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
    border: 1px solid transparent;
    border-radius: 12px;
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
    border-color: #6b0000;
    background: #faf5f5;
    color: #6b0000;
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
    background: #000000;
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
