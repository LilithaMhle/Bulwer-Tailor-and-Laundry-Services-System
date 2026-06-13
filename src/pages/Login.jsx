import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

export default function Login() {
  const { signIn, fetchUserProfile } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)

    try {
      // Step 1 — sign in with Supabase auth (via context)
      const { data, error: signInError } = await signIn({ email, password })

      if (signInError) {
        setError(signInError.message || 'Invalid email or password.')
        return
      }

      if (!data?.user?.id) {
        setError('Login failed. Please try again.')
        return
      }

      // Ensure the AuthContext profile is populated — use provided helper
      const profile = await fetchUserProfile(data.user.id)

      if (!profile || !profile.role) {
        setError('Account not found. Please contact support.')
        return
      }

      // Navigate based on role
      if (profile.role === 'admin') {
        navigate('/admin')
      } else if (profile.role === 'driver') {
        navigate('/driver')
      } else {
        navigate('/customer')
      }

    } catch (err) {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden">
      {/* Bubbles */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />

      <div className="flex flex-col items-center justify-center min-h-screen px-6">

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

          <h2 className="text-white text-[15px] font-extrabold mb-1">Welcome back</h2>
          <p className="text-[11px] mb-5" style={{ color: 'rgba(255,255,255,0.35)' }}>Sign in to continue</p>

          <form onSubmit={handleSubmit} noValidate>

            <div className="mb-4">
              <label className="block text-[9px] uppercase tracking-[1.2px] mb-2"
                style={{ color: 'rgba(255,255,255,0.38)' }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className="w-full px-3 py-2.5 rounded-lg text-white text-[13px] outline-none"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
            </div>

            <div className="mb-3">
              <label className="block text-[9px] uppercase tracking-[1.2px] mb-2"
                style={{ color: 'rgba(255,255,255,0.38)' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 rounded-lg text-white text-[13px] outline-none"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
            </div>

            <div className="text-right mb-5">
              <button
                type="button"
                onClick={() => alert('Please contact support to reset your password.')}
                className="text-[11px]"
                style={{ color: '#3882dc', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Forgot password?
              </button>
            </div>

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
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
              <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.2)' }}>or</span>
              <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.08)' }} />
            </div>

            <p className="text-center text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
              No account?{' '}
              <button
                type="button"
                onClick={() => navigate('/signup')}
                style={{ color: '#3882dc', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Create one
              </button>
            </p>

          </form>
        </div>
      </div>
    </div>
  )
}
