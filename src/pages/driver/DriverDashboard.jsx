import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { useDriverLocation } from '../../hooks/useDriverLocation'
import BottomNav from '../../components/BottomNav'

const ACTIVE_STATUSES = ['driver_assigned','driver_accepted','driver_en_route_pickup','driver_arrived_pickup','clothes_collected','at_store','service_in_progress','ready_for_delivery','out_for_delivery','driver_en_route_delivery']
const HISTORY_STATUSES = ['delivered','collected_from_store']

const STATUS_COLOR = { driver_assigned:'pill-blue', driver_accepted:'pill-blue', driver_en_route_pickup:'pill-amber', driver_arrived_pickup:'pill-amber', clothes_collected:'pill-purple', at_store:'pill-purple', service_in_progress:'pill-blue', ready_for_delivery:'pill-green', out_for_delivery:'pill-amber', driver_en_route_delivery:'pill-amber', delivered:'pill-green', collected_from_store:'pill-green' }

const STATUS_LABEL = { driver_assigned:'Assigned', driver_accepted:'Accepted', driver_en_route_pickup:'On way to pickup', driver_arrived_pickup:'Arrived at pickup', clothes_collected:'Clothes collected', at_store:'At store', service_in_progress:'Service in progress', ready_for_delivery:'Ready for delivery', out_for_delivery:'Out for delivery', driver_en_route_delivery:'Out for delivery', delivered:'Delivered ✓', collected_from_store:'Collected ✓' }

const NEXT_STATUS = { driver_assigned:'driver_accepted', driver_accepted:'driver_en_route_pickup', driver_en_route_pickup:'driver_arrived_pickup', driver_arrived_pickup:'clothes_collected', clothes_collected:'at_store', at_store:'driver_en_route_delivery', driver_en_route_delivery:'delivered', out_for_delivery:'delivered' }
const NEXT_LABEL  = { driver_assigned:'Accept Order', driver_accepted:'Start Pickup', driver_en_route_pickup:'Arrived at Pickup', driver_arrived_pickup:'Clothes Collected', clothes_collected:'Delivered to Store', at_store:'Start Delivery', driver_en_route_delivery:'Mark Delivered', out_for_delivery:'Mark Delivered' }

export default function DriverDashboard() {
  const { user, signOut, profile } = useAuth()
  const [driver, setDriver] = useState(null)
  const [activeOrders, setActiveOrders] = useState([])
  const [completedOrders, setCompletedOrders] = useState([])
  const [isOnline, setIsOnline] = useState(false)
  const [updating, setUpdating] = useState(null)
  const [tab, setTab] = useState('active')

  const { location: driverLocation, error: trackingError, isTracking } = useDriverLocation({
    driverId: driver?.id || user?.id,
    enabled: isOnline && Boolean(driver?.id || user?.id),
  })

  useEffect(() => { if (user?.id) loadAll() }, [user?.id])

  const loadAll = async () => {
    const [dRes, aRes, cRes] = await Promise.all([
      supabase.from('drivers').select('*').eq('id', user.id).single(),
      supabase.from('orders').select('*').eq('driver_id', user.id).in('status', ACTIVE_STATUSES).order('created_at', { ascending: false }),
      supabase.from('orders').select('*').eq('driver_id', user.id).in('status', HISTORY_STATUSES).order('created_at', { ascending: false }),
    ])
    if (!dRes.error && dRes.data) { setDriver(dRes.data); setIsOnline(dRes.data.is_online || false) }

    const enrich = async (orders) => {
      const ids = [...new Set((orders||[]).map(o=>o.customer_id).filter(Boolean))]
      const { data:p } = ids.length ? await supabase.from('profiles').select('id,full_name,phone').in('id',ids) : { data:[] }
      const pm = (p||[]).reduce((a,x)=>({...a,[x.id]:x}),{})
      return (orders||[]).map(o=>({ ...o, customer_name: pm[o.customer_id]?.full_name||null, customer_phone: pm[o.customer_id]?.phone||null }))
    }
    setActiveOrders(await enrich(aRes.data))
    setCompletedOrders(await enrich(cRes.data))
  }

  const toggleOnline = async () => {
    const next = !isOnline
    if (driver?.id) {
      await supabase.from('drivers').update({ is_online:next }).eq('id', user.id)
    } else {
      const { data } = await supabase.from('drivers').insert({ id:user.id, is_online:next }).select().single()
      if (data) setDriver(data)
    }
    setIsOnline(next)
    setDriver(prev => prev ? { ...prev, is_online:next } : prev)
  }

  const advanceStatus = async (orderId, currentStatus) => {
    const next = NEXT_STATUS[currentStatus]
    if (!next) return
    setUpdating(orderId)
    await supabase.from('orders').update({ status:next, updated_at:new Date().toISOString() }).eq('id', orderId)
    await loadAll()
    setUpdating(null)
  }

  const totalEarnings = completedOrders.reduce((s,o) => s+(o.total_amount||0), 0)
  const firstName = profile?.full_name?.split(' ')[0] || driver?.full_name?.split(' ')[0] || 'Driver'

  return (
    <div className="page-wrap" style={{ background:'#04111f' }}>
      <div className="orb orb-1"/><div className="orb orb-2"/>
      <div className="content-wrap">

        {/* Header */}
        <div className="top-header">
          <div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.35)', marginBottom:4 }}>DRIVER PORTAL</div>
            <h1 className="gradient-text" style={{ fontSize:20, fontWeight:800 }}>Hey, {firstName} 👋</h1>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            {/* GPS indicator */}
            <div style={{ display:'flex', alignItems:'center', gap:6, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:20, padding:'5px 12px' }}>
              <div style={{ width:7, height:7, borderRadius:'50%', background: isTracking ? '#3dc47e' : 'rgba(255,255,255,0.2)', boxShadow: isTracking ? '0 0 8px rgba(61,196,126,0.6)' : 'none' }}/>
              <span style={{ fontSize:10, color:'rgba(255,255,255,0.5)', fontWeight:600 }}>{isTracking ? 'GPS ON' : 'GPS OFF'}</span>
            </div>
            <div className="avatar"><span>{firstName[0]}</span></div>
          </div>
        </div>

        {/* Stats row */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginBottom:20 }}>
          {[
            { val: activeOrders.length,  lbl:'Active',    col:'#85b7eb' },
            { val: completedOrders.length, lbl:'Completed', col:'#3dc47e' },
            { val: `R${totalEarnings}`,  lbl:'Earned',    col:'#f5a623' },
          ].map(s => (
            <div key={s.lbl} className="stat-card" style={{ textAlign:'center', padding:'14px 10px' }}>
              <div className="stat-val" style={{ color:s.col, fontSize:20 }}>{s.val}</div>
              <div className="stat-lbl">{s.lbl}</div>
            </div>
          ))}
        </div>

        {/* Online toggle card */}
        <div className="glass-blue" style={{ padding:'16px 18px', marginBottom:24, display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
          <div>
            <div style={{ color:'#fff', fontWeight:700, fontSize:14, marginBottom:3 }}>
              {isOnline ? '🟢 You are Online' : '⚫ You are Offline'}
            </div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.45)' }}>
              {isOnline ? 'You can receive delivery assignments' : 'Toggle on to start receiving orders'}
            </div>
            {trackingError && <div style={{ fontSize:10, color:'#f5a623', marginTop:4 }}>⚠ {trackingError}</div>}
          </div>
          <div className="flex items-center gap-3">
            <div onClick={toggleOnline} className={`toggle ${isOnline ? 'on' : ''}`}/>
          </div>
        </div>

        {/* Driver profile card */}
        {driver && (
          <div className="driver-card" style={{ marginBottom:24 }}>
            <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:14 }}>
              <div className="avatar" style={{ width:52, height:52 }}>
                {driver.profile_photo_url
                  ? <img src={driver.profile_photo_url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                  : <span style={{ fontSize:20 }}>{firstName[0]}</span>}
              </div>
              <div>
                <div style={{ color:'#fff', fontWeight:700, fontSize:15 }}>{profile?.full_name || 'Driver'}</div>
                <div style={{ color:'rgba(255,255,255,0.45)', fontSize:12 }}>{profile?.phone || 'No phone'}</div>
                <div style={{ marginTop:4, display:'flex', gap:4 }}>
                  {[1,2,3,4,5].map(i => (
                    <svg key={i} width="11" height="11" viewBox="0 0 24 24" fill={i<=(driver.rating||0)?'#f5a623':'none'} stroke="#f5a623" strokeWidth="2">
                      <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
                    </svg>
                  ))}
                  <span style={{ fontSize:10, color:'rgba(255,255,255,0.4)', marginLeft:2 }}>{driver.rating ? driver.rating.toFixed(1) : 'N/A'}</span>
                </div>
              </div>
            </div>
            {(driver.car_make || driver.car_model) && (
              <div style={{ background:'rgba(255,255,255,0.05)', borderRadius:10, padding:'10px 14px', display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:8, fontSize:12 }}>
                <span style={{ color:'rgba(255,255,255,0.5)' }}>🚗 {[driver.car_make,driver.car_model,driver.car_year].filter(Boolean).join(' ')}</span>
                <span style={{ color:'#85b7eb', fontWeight:700 }}>{driver.number_plate || '—'}</span>
                {driver.car_color && <span style={{ color:'rgba(255,255,255,0.4)' }}>{driver.car_color}</span>}
              </div>
            )}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display:'flex', gap:8, marginBottom:16 }}>
          {[['active','Active Orders'],['history','Completed']].map(([k,l]) => (
            <button key={k} onClick={() => setTab(k)}
              style={{ flex:1, padding:'10px', borderRadius:12, fontWeight:700, fontSize:12, cursor:'pointer', background: tab===k ? '#1a5fbf' : 'rgba(255,255,255,0.05)', border: tab===k ? '1px solid rgba(56,130,220,0.4)' : '1px solid rgba(255,255,255,0.08)', color: tab===k ? '#fff' : 'rgba(255,255,255,0.5)' }}>
              {l}
            </button>
          ))}
        </div>

        {/* Active orders */}
        {tab === 'active' && (
          activeOrders.length === 0 ? (
            <div className="glass" style={{ padding:40, textAlign:'center' }}>
              <div style={{ fontSize:36, marginBottom:10 }}>🚚</div>
              <div style={{ color:'rgba(255,255,255,0.4)', fontSize:13, marginBottom:4 }}>No active orders</div>
              <div style={{ color:'rgba(255,255,255,0.25)', fontSize:11 }}>Go online to receive delivery assignments</div>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {activeOrders.map(order => (
                <div key={order.id} className="glass" style={{ padding:16 }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10, gap:10 }}>
                    <div>
                      <div style={{ color:'#fff', fontWeight:700, fontSize:14, marginBottom:4 }}>
                        {order.order_reference || order.id?.slice(0,8).toUpperCase()}
                      </div>
                      <div style={{ color:'rgba(255,255,255,0.5)', fontSize:11, marginBottom:4 }}>
                        {order.service_type?.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
                      </div>
                      <span className={`pill ${STATUS_COLOR[order.status] || 'pill-gray'}`}>
                        {STATUS_LABEL[order.status] || order.status}
                      </span>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ color:'#4a90d9', fontWeight:800, fontSize:16 }}>R{order.total_amount ?? 0}</div>
                    </div>
                  </div>

                  {order.delivery_address && (
                    <div style={{ background:'rgba(255,255,255,0.04)', borderRadius:8, padding:'8px 12px', marginBottom:10, fontSize:12, color:'rgba(255,255,255,0.6)' }}>
                      📍 {order.delivery_address}
                    </div>
                  )}
                  <div style={{ fontSize:12, color:'rgba(255,255,255,0.45)', marginBottom:12 }}>
                    Customer: {order.customer_name || 'Unknown'} {order.customer_phone ? `· ${order.customer_phone}` : ''}
                  </div>

                  {NEXT_STATUS[order.status] && (
                    <button onClick={() => advanceStatus(order.id, order.status)} disabled={updating===order.id}
                      className="btn-glow" style={{ width:'100%', justifyContent:'center', display:'flex', alignItems:'center', gap:8, opacity: updating===order.id ? 0.7:1 }}>
                      {updating===order.id
                        ? <><div style={{ width:14,height:14,borderRadius:'50%',border:'2px solid rgba(255,255,255,0.3)',borderTopColor:'#fff',animation:'spin 0.8s linear infinite' }}/> Updating…</>
                        : <>✓ {NEXT_LABEL[order.status]}</>}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )
        )}

        {/* Completed orders */}
        {tab === 'history' && (
          completedOrders.length === 0 ? (
            <div className="glass" style={{ padding:40, textAlign:'center' }}>
              <div style={{ fontSize:36, marginBottom:10 }}>📦</div>
              <div style={{ color:'rgba(255,255,255,0.4)', fontSize:13 }}>No completed deliveries yet</div>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {completedOrders.map(order => (
                <div key={order.id} className="order-card">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                    <div>
                      <div style={{ color:'#fff', fontWeight:700, fontSize:13, marginBottom:3 }}>
                        {order.order_reference || order.id?.slice(0,8).toUpperCase()}
                      </div>
                      <div style={{ fontSize:11, color:'rgba(255,255,255,0.45)' }}>
                        {order.service_type?.replace(/_/g,' ')} · {order.customer_name || '—'}
                      </div>
                      <div style={{ fontSize:10, color:'rgba(255,255,255,0.3)', marginTop:3 }}>
                        {new Date(order.created_at).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric'})}
                      </div>
                    </div>
                    <div style={{ textAlign:'right' }}>
                      <div style={{ color:'#3dc47e', fontWeight:800, fontSize:15 }}>R{order.total_amount ?? 0}</div>
                      <span className="pill pill-green" style={{ marginTop:6, display:'inline-block' }}>Delivered</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      <button onClick={signOut} className="btn-glow"
        style={{ position:'fixed', bottom:80, right:16, padding:'8px 16px', fontSize:11, background:'rgba(224,86,86,0.8)', border:'1px solid rgba(224,86,86,0.4)', boxShadow:'0 4px 16px rgba(224,86,86,0.3)', zIndex:200 }}>
        Logout
      </button>

      <BottomNav/>
      <style>{`@keyframes spin { to { transform:rotate(360deg); } }`}</style>
    </div>
  )
}
