import { useAuth } from '../../context/AuthContext'
import BottomNav from '../../components/BottomNav'

export default function CustomerProfile() {
  const { user, signOut } = useAuth()

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-20">
      {/* Floating bubble decorations */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="max-w-md mx-auto px-4 py-6 pb-20">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-white text-xl font-extrabold">Customer Profile</h1>
          <div className="bg-[rgba(56,130,220,0.15)] border border-[rgba(56,130,220,0.3)] rounded-md px-2 py-1">
            <span className="text-[#85b7eb] text-[10px] font-bold">Customer</span>
          </div>
        </div>

        {/* Profile info */}
        <div className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.09)] rounded-xl p-4 mb-6">
          <div className="flex items-center mb-4">
            <div className="w-16 h-16 rounded-full bg-[#0c447c] border border-[rgba(56,130,220,0.35)] flex items-center justify-center mr-4">
              <span className="text-white font-bold text-xl">
                {(user?.email || 'U')[0].toUpperCase()}
              </span>
            </div>
            <div>
              <div className="text-white font-bold text-lg">{user?.email}</div>
              <div className="text-[rgba(255,255,255,0.6)] text-sm">Customer Account</div>
            </div>
          </div>
        </div>

        {/* Sign out button */}
        <button
          onClick={signOut}
          className="w-full py-3 rounded-md bg-red-600 text-white font-extrabold text-sm mb-6"
        >
          Sign Out
        </button>
      </div>
      <BottomNav />
    </div>
  )
}
