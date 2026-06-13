import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// ─── SVG Icons ────────────────────────────────────────────────────────────────

const HomeIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />
    <path d="M9 21V12h6v9" />
  </svg>
)

const OrdersIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
    <path d="M14 2v6h6" />
    <line x1="8" y1="13" x2="16" y2="13" />
    <line x1="8" y1="17" x2="13" y2="17" />
  </svg>
)

const DashboardIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="8" height="8" rx="1.5" />
    <rect x="13" y="3" width="8" height="8" rx="1.5" />
    <rect x="3" y="13" width="8" height="8" rx="1.5" />
    <rect x="13" y="13" width="8" height="8" rx="1.5" />
  </svg>
)

const DeliveriesIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="9" width="22" height="9" rx="2" />
    <path d="M16 9V6a2 2 0 00-2-2H4" />
    <circle cx="6" cy="18" r="2" />
    <circle cx="18" cy="18" r="2" />
  </svg>
)

const ProfileIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
  </svg>
)

const InvoicesIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="4" y="2" width="16" height="18" rx="2" />
    <path d="M4 20l2-2 2 2 2-2 2 2 2-2 2 2" />
    <line x1="8" y1="8" x2="16" y2="8" />
    <line x1="8" y1="12" x2="13" y2="12" />
  </svg>
)

const ReportsIcon = ({ color }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3,17 7,11 10,14 14,8 18,10 21,6" />
    <line x1="3" y1="21" x2="21" y2="21" />
  </svg>
)

// ─── Tab definitions per role ─────────────────────────────────────────────────

const customerTabs = [
  { label: 'Home',   path: '/customer',        Icon: HomeIcon },
  { label: 'Orders', path: '/customer/orders',  Icon: OrdersIcon },
]

const driverTabs = [
  { label: 'Dashboard',  path: '/driver',             Icon: DashboardIcon },
  { label: 'Deliveries', path: '/driver/deliveries',  Icon: DeliveriesIcon },
  { label: 'Profile',    path: '/driver/profile',     Icon: ProfileIcon },
]

const adminTabs = [
  { label: 'Dashboard', path: '/admin',           Icon: DashboardIcon },
  { label: 'Orders',    path: '/admin/orders',    Icon: OrdersIcon },
  { label: 'Invoices',  path: '/admin/invoices',  Icon: InvoicesIcon },
  { label: 'Reports',   path: '/admin/reports',   Icon: ReportsIcon },
]

// ─── Component ────────────────────────────────────────────────────────────────

export default function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { profile } = useAuth()

  if (!profile) return null

  const role = profile.role

  let tabs = []
  if (role === 'customer') tabs = customerTabs
  else if (role === 'driver') tabs = driverTabs
  else if (role === 'admin') tabs = adminTabs

  if (tabs.length === 0) return null

  const activeColor = '#4a90d9'
  const inactiveColor = 'rgba(255,255,255,0.28)'

  return (
    <nav
      style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: 'rgba(4,17,31,0.92)',
        borderTop: '1px solid rgba(56,130,220,0.15)',
        padding: '8px 16px 18px',
        display: 'flex', justifyContent: 'space-around', alignItems: 'center',
        zIndex: 100, backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
        boxShadow: '0 -4px 30px rgba(0,0,0,0.4)',
      }}
    >
      {tabs.map(({ label, path, Icon }) => {
        const isActive = location.pathname === path || location.pathname.startsWith(path + '/')
        const color = isActive ? activeColor : inactiveColor
        return (
          <button key={label} onClick={() => navigate(path)}
            style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px',
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '6px 10px', minWidth: '44px', borderRadius: 12,
              background: isActive ? 'rgba(56,130,220,0.12)' : 'transparent',
              transition: 'background 0.2s',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Icon color={color} />
              {isActive && (
                <span style={{ position:'absolute', bottom:-3, left:'50%', transform:'translateX(-50%)', width:4, height:4, borderRadius:'50%', background:'#3882dc' }}/>
              )}
            </div>
            <span style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.5px', color, fontWeight: isActive ? '700' : '400' }}>
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}