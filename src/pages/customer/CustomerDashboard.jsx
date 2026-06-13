import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import BottomNav from '../../components/BottomNav'
import BulwerChatbot from '../../components/BulwerChatbot'

const STATUS_COLORS = {
  paid: 'pill-blue', driver_assigned: 'pill-amber', driver_accepted: 'pill-amber',
  driver_en_route_pickup: 'pill-amber', clothes_collected: 'pill-purple',
  at_store: 'pill-purple', service_in_progress: 'pill-blue',
  ready_for_delivery: 'pill-green', driver_en_route_delivery: 'pill-amber',
  delivered: 'pill-green', collected_from_store: 'pill-green', cancelled: 'pill-red',
}
const STATUS_LABELS = {
  paid: 'Paid', driver_assigned: 'Driver assigned', driver_accepted: 'Accepted',
  driver_en_route_pickup: 'On the way', clothes_collected: 'Collected',
  at_store: 'At store', service_in_progress: 'In progress',
  ready_for_delivery: 'Ready', driver_en_route_delivery: 'Out for delivery',
  delivered: 'Delivered ✓', collected_from_store: 'Collected ✓', cancelled: 'Cancelled',
}

const SERVICES = [
  { id:'washing',     name:'Washing',     price:'from R80',  icon:'👕' },
  { id:'ironing',     name:'Ironing',     price:'from R50',  icon:'🔥' },
  { id:'tailoring',   name:'Tailoring',   price:'from R120', icon:'✂️' },
  { id:'repairs',     name:'Repairs',     price:'from R60',  icon:'🧵' },
  { id:'alterations', name:'Alterations', price:'from R150', icon:'📏' },
  { id:'dry_clean',   name:'Dry Clean',   price:'from R200', icon:'🧼' },
]

export default function CustomerDashboard() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState('washing')

  const firstName = profile?.full_name?.split(' ')[0] || 'there'
  const initial = (profile?.full_name || 'U')[0].toUpperCase()

  useEffect(() => {
    if (!user?.id) { setLoading(false); return }
    supabase.from('orders').select('id,service_type,status,total_amount,created_at,order_reference')
      .eq('customer_id', user.id).order('created_at', { ascending: false }).limit(4)
      .then(({ data }) => { setOrders(data || []); setLoading(false) })
  }, [user?.id])

  const active = orders.filter(o => !['delivered','collected_from_store','cancelled'].includes(o.status))
  const done   = orders.filter(o =>  ['delivered','collected_from_store'].includes(o.status))

  return (
    <div className="page-wrap" style={{ background:'#04111f' }}>
      {/* Background orbs */}
      <div className="orb orb-1"/><div className="orb orb-2"/><div className="orb orb-3"/>

      <div className="content-wrap" style={{ paddingBottom: 100 }}>

        {/* ── Top bar ──────────────────────────────────── */}
        <div className="top-header">
          <div>
            <div style={{ fontSize:12, color:'rgba(255,255,255,0.4)', marginBottom:4 }}>WELCOME BACK</div>
            <h1 className="gradient-text" style={{ fontSize:22, fontWeight:800, lineHeight:1.1 }}>{firstName} 👋</h1>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <button onClick={() => navigate('/customer/faq')}
              style={{ background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'6px 12px', color:'rgba(255,255,255,0.55)', fontSize:11, fontWeight:600, cursor:'pointer' }}>
              Help & FAQ
            </button>
            <button onClick={signOut}
              style={{ background:'rgba(224,86,86,0.12)', border:'1px solid rgba(224,86,86,0.26)', borderRadius:10, padding:'6px 12px', color:'#ffb3b3', fontSize:11, fontWeight:600, cursor:'pointer' }}>
              Logout
            </button>
            <div className="avatar"><span>{initial}</span></div>
          </div>
        </div>

        {/* ── Active order banner ───────────────────────── */}
        {active.length > 0 && (
          <div className="glass-blue" style={{ padding:'14px 18px', marginBottom:20, display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, cursor:'pointer' }}
            onClick={() => navigate('/customer/orders')}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:8, height:8, borderRadius:'50%', background:'#3dc47e', boxShadow:'0 0 8px rgba(61,196,126,0.6)', flexShrink:0 }}/>
              <div>
                <div style={{ color:'#fff', fontWeight:700, fontSize:13 }}>
                  {active.length} active order{active.length > 1 ? 's' : ''}
                </div>
                <div style={{ color:'rgba(255,255,255,0.45)', fontSize:11, marginTop:1 }}>Tap to track your delivery</div>
              </div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
          </div>
        )}

        {/* ── Service selector ──────────────────────────── */}
        <div style={{ marginBottom:24 }}>
          <div className="section-label">Select a Service</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:8 }}>
            {SERVICES.map(s => (
              <button key={s.id} className={`svc-chip ${selected === s.id ? 'active' : ''}`}
                onClick={() => setSelected(s.id)}>
                <span className="icon">{s.icon}</span>
                <span className="name">{s.name}</span>
                <span className="price">{s.price}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Quick actions ─────────────────────────────── */}
        <div style={{ marginBottom:24 }}>
          <div className="section-label">Quick Actions</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10 }}>
            {/* Place order — primary */}
            <button onClick={() => navigate('/customer/place-order')}
              style={{ gridColumn:'1 / -1', background:'linear-gradient(135deg,#1a5fbf,#2d7dd9)', border:'1px solid rgba(56,130,220,0.4)', borderRadius:16, padding:'16px 20px', cursor:'pointer', display:'flex', alignItems:'center', gap:14, boxShadow:'0 4px 24px rgba(56,130,220,0.25)', textAlign:'left' }}>
              <div style={{ width:44, height:44, borderRadius:12, background:'rgba(255,255,255,0.15)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>🧺</div>
              <div>
                <div style={{ color:'#fff', fontWeight:700, fontSize:14 }}>Place New Order</div>
                <div style={{ color:'rgba(255,255,255,0.65)', fontSize:11, marginTop:2 }}>Start a new laundry or tailoring job</div>
              </div>
              <svg style={{ marginLeft:'auto' }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
            </button>

            <button onClick={() => navigate('/customer/orders')}
              className="glass" style={{ padding:'14px 16px', cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:12 }}>
              <span style={{ fontSize:20 }}>📋</span>
              <div>
                <div style={{ color:'#fff', fontWeight:700, fontSize:13 }}>My Orders</div>
                <div style={{ color:'rgba(255,255,255,0.4)', fontSize:10, marginTop:1 }}>View &amp; track orders</div>
              </div>
            </button>

            <button onClick={() => navigate('/customer/faq')}
              className="glass" style={{ padding:'14px 16px', cursor:'pointer', textAlign:'left', display:'flex', alignItems:'center', gap:12 }}>
              <span style={{ fontSize:20 }}>❓</span>
              <div>
                <div style={{ color:'#fff', fontWeight:700, fontSize:13 }}>Help &amp; FAQ</div>
                <div style={{ color:'rgba(255,255,255,0.4)', fontSize:10, marginTop:1 }}>Common questions</div>
              </div>
            </button>
          </div>
        </div>

        {/* ── Recent orders ─────────────────────────────── */}
        <div>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <div className="section-label" style={{ marginBottom:0 }}>Recent Orders</div>
            <button onClick={() => navigate('/customer/orders')} style={{ background:'none', border:'none', cursor:'pointer', color:'#85b7eb', fontSize:11, fontWeight:600 }}>
              View all →
            </button>
          </div>

          {loading ? (
            <div style={{ display:'flex', justifyContent:'center', padding:'32px 0' }}>
              <div style={{ width:32, height:32, borderRadius:'50%', border:'2px solid rgba(56,130,220,0.2)', borderTopColor:'#3882dc', animation:'spin 0.8s linear infinite' }}/>
            </div>
          ) : orders.length === 0 ? (
            <div className="glass" style={{ padding:32, textAlign:'center' }}>
              <div style={{ fontSize:36, marginBottom:10 }}>🧺</div>
              <div style={{ color:'rgba(255,255,255,0.4)', fontSize:13, marginBottom:6 }}>No orders yet</div>
              <div style={{ color:'rgba(255,255,255,0.25)', fontSize:11 }}>Your order history will appear here</div>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {orders.map(o => (
                <button key={o.id} className="order-card" onClick={() => navigate(`/customer/track/${o.id}`)}
                  style={{ width:'100%', textAlign:'left', cursor:'pointer' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', gap:10 }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4, flexWrap:'wrap' }}>
                        <span style={{ color:'#fff', fontWeight:700, fontSize:13, textTransform:'capitalize' }}>
                          {o.service_type?.replace('_',' ') || 'Order'}
                        </span>
                        <span className={`pill ${STATUS_COLORS[o.status] || 'pill-gray'}`}>
                          {STATUS_LABELS[o.status] || o.status}
                        </span>
                      </div>
                      <div style={{ fontSize:11, color:'rgba(255,255,255,0.35)' }}>
                        {new Date(o.created_at).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric'})}
                        {o.order_reference && <span style={{ marginLeft:8 }}>{o.order_reference}</span>}
                      </div>
                    </div>
                    <div style={{ color:'#4a90d9', fontWeight:800, fontSize:15, flexShrink:0 }}>
                      R{o.total_amount ?? '—'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FAB — place order, right side */}
      <button onClick={() => navigate('/customer/place-order')}
        style={{ position:'fixed', bottom:80, right:16, width:52, height:52, borderRadius:'50%', background:'linear-gradient(135deg,#1a5fbf,#2d7dd9)', border:'1.5px solid rgba(56,130,220,0.4)', boxShadow:'0 4px 24px rgba(56,130,220,0.4)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', zIndex:50 }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>
      </button>

      {/* Chatbot — left side, below FAB level */}
      <BulwerChatbot />
      <BottomNav />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
