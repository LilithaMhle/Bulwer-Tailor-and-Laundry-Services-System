import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

export default function ForgotPasswordConfirmation() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const type = useMemo(() => searchParams.get('type') || 'reset', [searchParams])

  const title = type === 'request' ? 'Check your email' : 'Password updated'
  const description =
    type === 'request'
      ? 'We sent password reset instructions to your email. Follow the link to set a new password.'
      : 'Your password has been updated successfully. You can now sign in with your new password.'
  const buttonText = type === 'request' ? 'Back to login' : 'Return to login'

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden">
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="flex flex-col items-center justify-center min-h-screen px-6">
        <div className="w-full max-w-sm rounded-xl border border-[rgba(255,255,255,0.09)] bg-[rgba(255,255,255,0.04)] p-6">
          <div className="mb-6 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-[#1a5fbf] flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </div>
          </div>
          <h1 className="text-white text-xl font-extrabold mb-3">{title}</h1>
          <p className="text-[rgba(255,255,255,0.64)] text-sm mb-6">{description}</p>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-3 rounded-md bg-[#1a5fbf] text-white font-extrabold text-sm"
          >
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  )
}
