import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Splash() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/login')
    }, 3000)

    return () => clearTimeout(timer)
  }, [navigate])

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden flex items-center justify-center">
      {/* Floating bubble decorations */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="text-center max-w-sm mx-auto px-6">
        {/* Logo SVG */}
        <div className="mb-8">
          <svg width="80" height="80" viewBox="0 0 80 80" className="mx-auto">
            {/* T-shirt body */}
            <path
              d="M40 15 L50 25 L55 35 L55 55 L25 55 L25 35 L30 25 Z"
              fill="rgba(56,130,220,0.25)"
              stroke="#3882dc"
              strokeWidth="1.8"
            />
            {/* Collar */}
            <path
              d="M35 25 Q40 20 45 25"
              fill="none"
              stroke="#3882dc"
              strokeWidth="1.8"
            />
            {/* Sleeves */}
            <path
              d="M25 30 L20 35 L20 40 L25 35"
              fill="rgba(56,130,220,0.25)"
              stroke="#3882dc"
              strokeWidth="1.8"
            />
            <path
              d="M55 30 L60 35 L60 40 L55 35"
              fill="rgba(56,130,220,0.25)"
              stroke="#3882dc"
              strokeWidth="1.8"
            />
            {/* Hanger hook */}
            <path
              d="M40 15 Q45 10 50 15"
              fill="none"
              stroke="#3882dc"
              strokeWidth="2"
            />
            {/* Swirling tornado/spiral */}
            <path
              d="M40 60 Q45 65 40 70 Q35 65 40 60"
              fill="none"
              stroke="#3882dc"
              strokeWidth="3"
            />
            <path
              d="M40 65 Q42 68 40 71 Q38 68 40 65"
              fill="none"
              stroke="#1a5fbf"
              strokeWidth="2"
            />
            <path
              d="M40 68 Q41 70 40 72 Q39 70 40 68"
              fill="none"
              stroke="#3882dc"
              strokeWidth="1.5"
            />
            {/* Dissolving dots */}
            <circle cx="40" cy="72" r="1" fill="#3882dc" opacity="0.8" />
            <circle cx="40" cy="74" r="0.8" fill="#3882dc" opacity="0.6" />
            <circle cx="40" cy="76" r="0.6" fill="#3882dc" opacity="0.4" />
          </svg>
        </div>

        {/* Text content */}
        <div className="mb-6">
          <h1 className="text-white text-xl font-extrabold mb-1">Bulwer Tailor</h1>
          <p className="text-[rgba(255,255,255,0.45)] text-xs">& Laundry Services</p>
        </div>

        {/* Divider */}
        <div className="w-9 h-px bg-[#3882dc] mx-auto mb-6"></div>

        {/* Slogan */}
        <h2 className="text-white text-lg font-extrabold mb-4 leading-tight">
          Your clothes deserve nothing less than perfect.
        </h2>
        <p className="text-[rgba(255,255,255,0.38)] text-xs mb-8">
          Precision tailoring. Spotless laundry. Delivered to your door — no excuses.
        </p>

        {/* Animated loader */}
        <div className="mb-4">
          <div className="w-32 h-0.5 bg-[rgba(255,255,255,0.07)] rounded mx-auto overflow-hidden">
            <div className="h-full bg-[#3882dc] rounded animate-lfill"></div>
          </div>
        </div>

        {/* Loading text */}
        <p className="text-[rgba(255,255,255,0.18)] text-xs uppercase tracking-widest">
          Loading your experience
        </p>
      </div>

      <style>{`
        @keyframes lfill {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .animate-lfill {
          animation: lfill 3s ease-in-out;
        }
      `}</style>
    </div>
  )
}
