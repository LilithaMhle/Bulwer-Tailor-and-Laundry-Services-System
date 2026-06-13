import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ForgotPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [mode, setMode] = useState('request')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(null)

  const appBaseUrl = import.meta.env.VITE_APP_URL || window.location.origin

  useEffect(() => {
    const type = searchParams.get('type')
    const accessToken = searchParams.get('access_token')
    if (type === 'recovery' && accessToken) {
      setMode('reset')
    } else {
      setMode('request')
    }
  }, [searchParams])

  const handleRequestSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setMessage('')

    if (!email.trim()) {
      setError({ message: 'Please enter your email address.' })
      setLoading(false)
      return
    }

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${appBaseUrl}/forgot-password`
    })

    if (resetError) {
      setError(resetError)
      setLoading(false)
      return
    }

    setLoading(false)
    navigate('/forgot-password-confirmation?type=request')
  }

  const handleResetSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setMessage('')

    if (!password || !confirmPassword) {
      setError({ message: 'Please enter and confirm your new password.' })
      setLoading(false)
      return
    }

    if (password !== confirmPassword) {
      setError({ message: 'Passwords do not match.' })
      setLoading(false)
      return
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password,
    })

    if (updateError) {
      setError(updateError)
      setLoading(false)
      return
    }

    setLoading(false)
    navigate('/forgot-password-confirmation?type=reset')
  }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden">
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="flex flex-col items-center justify-center min-h-screen px-6">
        <div className="mb-6">
          <div className="w-13 h-13 rounded-lg bg-[rgba(14,50,110,0.5)] border border-[rgba(56,130,220,0.35)] flex items-center justify-center">
            <svg width="52" height="52" viewBox="0 0 80 80">
              <path d="M40 15 L50 25 L55 35 L55 55 L25 55 L25 35 L30 25 Z" fill="rgba(56,130,220,0.25)" stroke="#3882dc" strokeWidth="1.8" />
              <path d="M35 25 Q40 20 45 25" fill="none" stroke="#3882dc" strokeWidth="1.8" />
              <path d="M25 30 L20 35 L20 40 L25 35" fill="rgba(56,130,220,0.25)" stroke="#3882dc" strokeWidth="1.8" />
              <path d="M55 30 L60 35 L60 40 L55 35" fill="rgba(56,130,220,0.25)" stroke="#3882dc" strokeWidth="1.8" />
              <path d="M40 15 Q45 10 50 15" fill="none" stroke="#3882dc" strokeWidth="2" />
              <path d="M40 60 Q45 65 40 70 Q35 65 40 60" fill="none" stroke="#3882dc" strokeWidth="3" />
              <path d="M40 65 Q42 68 40 71 Q38 68 40 65" fill="none" stroke="#1a5fbf" strokeWidth="2" />
              <path d="M40 68 Q41 70 40 72 Q39 70 40 68" fill="none" stroke="#3882dc" strokeWidth="1.5" />
              <circle cx="40" cy="72" r="1" fill="#3882dc" opacity="0.8" />
              <circle cx="40" cy="74" r="0.8" fill="#3882dc" opacity="0.6" />
              <circle cx="40" cy="76" r="0.6" fill="#3882dc" opacity="0.4" />
            </svg>
          </div>
        </div>

        <h1 className="text-white text-sm font-extrabold mb-8">Bulwer Tailor & Laundry</h1>

        <div className="w-full max-w-sm rounded-xl border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.04)] p-4">
          <h2 className="text-white text-[15px] font-extrabold mb-1">
            {mode === 'reset' ? 'Set a new password' : 'Reset your password'}
          </h2>
          <p className="text-[rgba(255,255,255,0.35)] text-[11px] mb-4">
            {mode === 'reset'
              ? 'Enter a secure new password to complete recovery.'
              : 'Enter your email to receive password reset instructions.'}
          </p>

          <form onSubmit={mode === 'reset' ? handleResetSubmit : handleRequestSubmit}>
            {mode === 'request' ? (
              <div className="mb-4">
                <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-2">
                  Email address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white placeholder-[rgba(255,255,255,0.22)] outline-none focus:border-[rgba(56,130,220,0.55)]"
                  required
                />
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-2">
                    New password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white placeholder-[rgba(255,255,255,0.22)] outline-none focus:border-[rgba(56,130,220,0.55)]"
                    required
                  />
                </div>
                <div className="mb-6">
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-2">
                    Confirm password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white placeholder-[rgba(255,255,255,0.22)] outline-none focus:border-[rgba(56,130,220,0.55)]"
                    required
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-md bg-[#1a5fbf] text-white font-extrabold text-sm mb-4"
              disabled={loading}
            >
              {loading
                ? mode === 'reset'
                  ? 'Saving new password...'
                  : 'Sending reset email...'
                : mode === 'reset'
                ? 'Save password'
                : 'Send reset email'}
            </button>
          </form>

          {error && (
            <p className="text-red-400 text-[11px] mt-4 text-center">{error.message}</p>
          )}
          {message && (
            <p className="text-green-400 text-[11px] mt-4 text-center">{message}</p>
          )}

          <p className="text-center text-[11px] mt-4">
            Remembered your password?{' '}
            <button onClick={() => navigate('/login')} className="text-[#3882dc]">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}
