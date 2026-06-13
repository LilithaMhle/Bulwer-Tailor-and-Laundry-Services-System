import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName]             = useState('')
  const [email, setEmail]                   = useState('')
  const [phone, setPhone]                   = useState('')
  const [password, setPassword]             = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const validate = () => {
    const errors = {}
    if (!fullName.trim())       errors.fullName = 'Full name is required'
    if (!email.trim())          errors.email    = 'Email is required'
    if (!phone.trim())          errors.phone    = 'Phone number is required'
    if (!password)              errors.password = 'Password is required'
    if (password.length < 6)   errors.password = 'Password must be at least 6 characters'
    if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match'
    return errors
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setLoading(true)

    try {
      const { data, error: signUpError } = await signUp({
  email:     email.trim(),
  password,
  full_name: fullName.trim(),
  phone:     phone.trim(),
})

      if (signUpError) {
        setError(signUpError.message || 'Could not create account. Please try again.')
        setLoading(false)
        return
      }

      setLoading(false)
      // Navigate to login with a small delay so state clears
      setTimeout(() => navigate('/login'), 300)

    } catch (err) {
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const inputClass = "w-full px-3 py-2.5 rounded-lg text-white text-[13px] outline-none"
  const inputStyle = { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }
  const labelClass = "block text-[9px] uppercase tracking-[1.2px] mb-2"
  const labelStyle = { color: 'rgba(255,255,255,0.38)' }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden">
      {/* Bubbles */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />

      <div className="flex flex-col items-center justify-center min-h-screen px-6 py-10">

        {/* Logo */}
        <div className="mb-4 w-16 h-16 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(14,50,110,0.5)', border: '1px solid rgba(56,130,220,0.35)' }}>
          <svg width="44" height="44" viewBox="0 0 80 80" fill="none">
            <path d="M40 15 L50 25 L55 35 L55 55 L25 55 L25 35 L30 25 Z"
              fill="rgba(56,130,220,0.25)" stroke="#3882dc" strokeWidth="1.8" />
            <path d="M35 25 Q40 20 45 25" fill="none" stroke="#3882dc" strokeWidth="1.8" />
            <path d="M25 30 L20 35 L20 40 L25 35" fill="rgba(56,130,220,0.25)" stroke="#3882dc" strokeWidth="1.8" />
            <path d="M55 30 L60 35 L60 40 L55 35" fill="rgba(56,130,220,0.25)" stroke="#3882dc" strokeWidth="1.8" />
            <path d="M40 15 Q45 10 50 15" fill="none" stroke="#3882dc" strokeWidth="2" />
            <path d="M40 60 Q45 65 40 70 Q35 65 40 60" fill="none" stroke="#3882dc" strokeWidth="3" />
            <path d="M40 65 Q42 68 40 71 Q38 68 40 65" fill="none" stroke="#1a5fbf" strokeWidth="2" />
            <circle cx="40" cy="72" r="1" fill="#3882dc" opacity="0.8" />
            <circle cx="40" cy="74" r="0.8" fill="#3882dc" opacity="0.5" />
          </svg>
        </div>

        <p className="text-white text-[13px] font-extrabold mb-6">Bulwer Tailor & Laundry</p>

        {/* Card */}
        <div className="w-full max-w-sm rounded-xl p-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>

          <h2 className="text-white text-[15px] font-extrabold mb-1">Create your account</h2>
          <p className="text-[11px] mb-5" style={{ color: 'rgba(255,255,255,0.35)' }}>
            Join Bulwer Tailor & Laundry
          </p>

          <form onSubmit={handleSubmit} noValidate>

            {/* Full name */}
            <div className="mb-4">
              <label className={labelClass} style={labelStyle}>Full name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className={inputClass}
                style={inputStyle}
              />
              {fieldErrors.fullName && (
                <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div className="mb-4">
              <label className={labelClass} style={labelStyle}>Email address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className={inputClass}
                style={inputStyle}
              />
              {fieldErrors.email && (
                <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.email}</p>
              )}
            </div>

            {/* Phone */}
            <div className="mb-4">
              <label className={labelClass} style={labelStyle}>Phone number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+27 82 000 0000"
                className={inputClass}
                style={inputStyle}
              />
              {fieldErrors.phone && (
                <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.phone}</p>
              )}
            </div>

            {/* Password */}
            <div className="mb-4">
              <label className={labelClass} style={labelStyle}>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className={inputClass}
                style={inputStyle}
              />
              {fieldErrors.password && (
                <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.password}</p>
              )}
            </div>

            {/* Confirm password */}
            <div className="mb-5">
              <label className={labelClass} style={labelStyle}>Confirm password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className={inputClass}
                style={inputStyle}
              />
              {fieldErrors.confirmPassword && (
                <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.confirmPassword}</p>
              )}
            </div>

            {/* General error */}
            {error && (
              <div className="mb-4 px-3 py-2 rounded-lg text-[12px]"
                style={{ background: 'rgba(226,75,74,0.12)', border: '1px solid rgba(226,75,74,0.3)', color: '#F09595' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-lg text-white font-extrabold text-[13px] mb-4"
              style={{
                background: loading ? 'rgba(255,255,255,0.08)' : '#1a5fbf',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24"
                    fill="none" stroke="white" strokeWidth="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                  </svg>
                  Creating account...
                </span>
              ) : 'Create Account'}
            </button>

            <p className="text-center text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => navigate('/login')}
                style={{ color: '#3882dc', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Sign in
              </button>
            </p>

          </form>
        </div>
      </div>
    </div>
  )
}
