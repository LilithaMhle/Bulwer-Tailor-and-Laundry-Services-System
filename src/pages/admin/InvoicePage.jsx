import { useState, useEffect } from 'react'
import { jsPDF } from 'jspdf'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import BottomNav from '../../components/BottomNav'

const SVC_LABELS = { washing:'Washing', ironing:'Ironing', tailoring:'Tailoring', repairs:'Repairs', alterations:'Alterations', dry_clean:'Dry Cleaning' }
const STATUS_PILL = { delivered:'pill-green', paid:'pill-blue', cancelled:'pill-red', service_in_progress:'pill-amber', at_store:'pill-purple' }

function buildPDFData(order, driverName, customerProfile, driverVehicle) {
  const ref = order.order_reference || order.id?.slice(0,8).toUpperCase() || 'N/A'
  const svc = SVC_LABELS[order.service_type] || order.service_type || 'Service'
  const amount = order.total_amount ?? 0
  const isDelivery = order.collection_option === 'pickup_deliver' || order.collection_option === 'bring_deliver'
  const date = new Date(order.created_at)

  return {
    ref, svc, amount, isDelivery, date,
    invoiceNo: `INV-${ref}-${date.getFullYear()}`,
    dateStr:   date.toLocaleDateString('en-ZA', { day:'numeric', month:'long', year:'numeric' }),
    timeStr:   date.toLocaleTimeString('en-ZA'),
    status:    order.status?.replace(/_/g,' ').replace(/\b\w/g, c => c.toUpperCase()) || 'N/A',
    isPaid:    ['delivered','paid','collected_from_store'].includes(order.status),
    customer: {
      name:    customerProfile?.full_name || order.customer_full_name || 'Customer',
      email:   customerProfile?.email || 'N/A',
      phone:   customerProfile?.phone || order.customer_phone || 'N/A',
      id:      order.customer_id?.slice(0,12) || 'N/A',
      address: order.delivery_address || 'N/A',
    },
    driver: {
      name:  driverName || order.driver_full_name || 'Not assigned',
      phone: order.driver_phone || 'N/A',
      plate: driverVehicle?.number_plate || order.driver_number_plate || 'N/A',
      car:   [driverVehicle?.car_make || order.car_make, driverVehicle?.car_model || order.car_model, driverVehicle?.car_year || order.car_year, driverVehicle?.car_color || order.car_color].filter(Boolean).join(' ') || 'N/A',
      photo: driverVehicle?.car_photo_url || order.car_photo_url || null,
    },
    collectionOption: { pickup_deliver:'Driver pickup + delivery', bring_deliver:'Customer brings + delivery', pickup_collect:'Driver pickup + customer collects', bring_collect:'Customer brings & collects' }[order.collection_option] || 'N/A',
    deliveryAddress: order.delivery_address || 'In-store collection',
    serviceItems: order.service_items || null,
    pickupFee: order.pickup_fee ?? 0,
    deliveryFee: order.delivery_fee ?? 0,
    notes: order.special_instructions || order.notes || null,
  }
}

function downloadPDF(d) {
  const { jsPDF: _jsPDF } = window.jspdf || {}
  const doc = new jsPDF({ unit:'pt', format:'a4' })
  const pw = doc.internal.pageSize.getWidth()
  const ph = doc.internal.pageSize.getHeight()
  const m = 44
  let y = 0

  // ── Header ──────────────────────────────────────────────────
  doc.setFillColor(8, 20, 46)
  doc.rect(0, 0, pw, 72, 'F')
  doc.setFontSize(18); doc.setFont(undefined,'bold'); doc.setTextColor(255,255,255)
  doc.text('BULWER TAILOR & LAUNDRY SERVICES', pw/2, 26, { align:'center' })
  doc.setFontSize(9); doc.setFont(undefined,'normal'); doc.setTextColor(160,190,230)
  doc.text('Professional Laundry · Tailoring · Alterations · Dry Cleaning', pw/2, 42, { align:'center' })
  doc.text('Bulwer, KwaZulu-Natal, South Africa  |  Est. 2018', pw/2, 56, { align:'center' })

  // Blue accent bar
  doc.setFillColor(26, 95, 191)
  doc.rect(0, 72, pw, 4, 'F')

  y = 96

  // ── Invoice title + meta ─────────────────────────────────────
  doc.setFontSize(22); doc.setFont(undefined,'bold'); doc.setTextColor(8,20,46)
  doc.text('TAX INVOICE', m, y)
  doc.setFontSize(9); doc.setFont(undefined,'normal'); doc.setTextColor(80,90,110)
  doc.text(`Invoice No: ${d.invoiceNo}`, pw - m, y - 8, { align:'right' })
  doc.text(`Date: ${d.dateStr}`, pw - m, y + 6, { align:'right' })
  doc.text(`Time: ${d.timeStr}`, pw - m, y + 20, { align:'right' })
  y += 34

  doc.setDrawColor(26, 95, 191); doc.setLineWidth(1); doc.line(m, y, pw-m, y)
  y += 14

  // ── Bill to / Order Info ─────────────────────────────────────
  const col2 = pw/2 + 8
  doc.setFontSize(8); doc.setFont(undefined,'bold'); doc.setTextColor(26,95,191)
  doc.text('BILL TO', m, y); doc.text('ORDER DETAILS', col2, y)
  y += 10

  doc.setFont(undefined,'normal'); doc.setTextColor(20,20,30); doc.setFontSize(10)
  const leftRows = [
    ['Customer Name', d.customer.name],
    ['Customer ID',   d.customer.id],
    ['Email',         d.customer.email],
    ['Phone',         d.customer.phone],
    ['Address',       d.customer.address.substring(0,36)],
  ]
  const rightRows = [
    ['Order Ref',      d.ref],
    ['Service',        d.svc],
    ['Order Status',   d.status],
    ['Collection',     d.collectionOption],
    ['Delivery Addr',  d.deliveryAddress.substring(0,30)],
    ['Notes',          (d.notes || 'None').substring(0,30)],
  ]
  const baseY = y
  leftRows.forEach(([l,v], i) => {
    doc.setTextColor(100,110,130); doc.text(l + ':', m, baseY + i*14)
    doc.setTextColor(20,20,30); doc.setFont(undefined,'bold')
    doc.text(v, m + 90, baseY + i*14)
    doc.setFont(undefined,'normal')
  })
  rightRows.forEach(([l,v], i) => {
    doc.setTextColor(100,110,130); doc.text(l + ':', col2, baseY + i*14)
    doc.setTextColor(20,20,30); doc.setFont(undefined,'bold')
    doc.text(v, col2 + 82, baseY + i*14)
    doc.setFont(undefined,'normal')
  })
  y = baseY + Math.max(leftRows.length, rightRows.length) * 14 + 14

  // ── Driver Section ────────────────────────────────────────────
  doc.setFillColor(240, 245, 255)
  doc.rect(m, y, pw - m*2, 50, 'F')
  doc.setFontSize(8); doc.setFont(undefined,'bold'); doc.setTextColor(26,95,191)
  doc.text('ASSIGNED DRIVER / VEHICLE', m + 8, y + 12)
  doc.setFont(undefined,'normal'); doc.setTextColor(20,20,30); doc.setFontSize(10)
  const dRows = [
    [`Driver Name: ${d.driver.name}`, `Driver Phone: ${d.driver.phone}`],
    [`Plate Number: ${d.driver.plate}`, `Vehicle: ${d.driver.car}`],
  ]
  dRows.forEach(([left, right], i) => {
    doc.text(left, m + 8, y + 24 + i * 14)
    doc.text(right, col2, y + 24 + i * 14)
  })
  y += 64

  // ── Items table ───────────────────────────────────────────────
  doc.setFillColor(8, 20, 46)
  doc.rect(m, y, pw - m*2, 22, 'F')
  doc.setFont(undefined,'bold'); doc.setFontSize(9); doc.setTextColor(255,255,255)
  doc.text('Description', m+6, y+14); doc.text('Type', m+200, y+14)
  doc.text('Price', pw-m-50, y+14, { align:'right' })
  y += 22

  const items = []
  items.push({ desc: `${d.svc} Service`, type: d.svc, price: d.amount - (d.pickupFee||0) - (d.deliveryFee||0) })
  if (d.pickupFee > 0)   items.push({ desc:'Pickup Fee',   type:'Logistics', price:d.pickupFee })
  if (d.deliveryFee > 0) items.push({ desc:'Delivery Fee', type:'Logistics', price:d.deliveryFee })

  doc.setFont(undefined,'normal'); doc.setTextColor(20,20,30); doc.setFontSize(10)
  items.forEach((item, idx) => {
    if (idx % 2 === 0) { doc.setFillColor(247,250,255); doc.rect(m, y, pw-m*2, 18, 'F') }
    doc.text(item.desc, m+6, y+12); doc.text(item.type, m+200, y+12)
    doc.text(`R${Number(item.price).toFixed(2)}`, pw-m-6, y+12, { align:'right' })
    doc.setDrawColor(220,228,245); doc.line(m, y+18, pw-m, y+18)
    y += 18
  })
  y += 10

  // ── Total ─────────────────────────────────────────────────────
  doc.setFillColor(8, 20, 46)
  doc.rect(pw-m-180, y, 180, 28, 'F')
  doc.setFont(undefined,'bold'); doc.setFontSize(12); doc.setTextColor(255,255,255)
  doc.text('TOTAL:', pw-m-170, y+18)
  doc.text(`R${Number(d.amount).toFixed(2)}`, pw-m-6, y+18, { align:'right' })
  y += 38

  // Status badge
  doc.setFillColor(...(d.isPaid ? [30,120,50] : [180,60,60]))
  doc.roundedRect(m, y, 100, 22, 4, 4, 'F')
  doc.setFont(undefined,'bold'); doc.setFontSize(9); doc.setTextColor(255,255,255)
  doc.text(`STATUS: ${d.isPaid ? 'PAID' : 'UNPAID'}`, m+50, y+14, { align:'center' })
  y += 36

  // ── Footer ────────────────────────────────────────────────────
  doc.setFillColor(8, 20, 46)
  doc.rect(0, ph-40, pw, 40, 'F')
  doc.setFont(undefined,'italic'); doc.setFontSize(9); doc.setTextColor(160,190,230)
  doc.text('Thank you for choosing Bulwer Tailor & Laundry Services!', pw/2, ph-22, { align:'center' })
  doc.setFont(undefined,'normal'); doc.setFontSize(7.5); doc.setTextColor(100,130,170)
  doc.text('This is a computer-generated invoice — no signature required.  Ref: '+d.invoiceNo, pw/2, ph-9, { align:'center' })

  doc.save(`${d.invoiceNo}.pdf`)
}

export default function InvoicePage() {
  const { signOut } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [downloading, setDownloading] = useState(null)

  useEffect(() => { fetchOrders() }, [filter])

  const fetchOrders = async () => {
    setLoading(true)
    let q = supabase.from('orders').select('*').order('created_at', { ascending:false })
    if (filter === 'today') {
      const d = new Date(); d.setHours(0,0,0,0)
      q = q.gte('created_at', d.toISOString())
    } else if (filter === 'week') {
      q = q.gte('created_at', new Date(Date.now()-7*86400000).toISOString())
    } else if (filter === 'month') {
      const m = new Date(); m.setDate(1); m.setHours(0,0,0,0)
      q = q.gte('created_at', m.toISOString())
    }
    const { data: ordersData } = await q

    if (!ordersData?.length) { setOrders([]); setLoading(false); return }

    const custIds   = [...new Set(ordersData.map(o=>o.customer_id).filter(Boolean))]
    const driverIds = [...new Set(ordersData.map(o=>o.driver_id).filter(Boolean))]

    const [{ data:custProfiles }, { data:driverProfiles }, { data:driverVehicles }, { data:driverDetails }] = await Promise.all([
      custIds.length   ? supabase.from('profiles').select('id,full_name,email,phone').in('id',custIds)   : { data:[] },
      driverIds.length ? supabase.from('profiles').select('id,full_name,phone').in('id',driverIds)       : { data:[] },
      driverIds.length ? supabase.from('drivers').select('id,full_name,car_make,car_model,car_year,car_color,number_plate,car_photo_url').in('id',driverIds) : { data:[] },
      driverIds.length ? supabase.from('drivers').select('id,full_name').in('id',driverIds) : { data:[] },
    ])

    const cpMap = (custProfiles||[]).reduce((a,p)=>({...a,[p.id]:p}),{})
    const dpMap = (driverProfiles||[]).reduce((a,p)=>({...a,[p.id]:p}),{})
    const dvMap = (driverVehicles||[]).reduce((a,v)=>({...a,[v.id]:v}),{})
    const ddMap = (driverDetails||[]).reduce((a,d)=>({...a,[d.id]:d}),{})

    setOrders(ordersData.map(o => ({
      ...o,
      _cust:   cpMap[o.customer_id] || null,
      _driver: dpMap[o.driver_id]?.full_name || ddMap[o.driver_id]?.full_name || o.driver_full_name || null,
      _vehicle:dvMap[o.driver_id] || null,
    })))
    setLoading(false)
  }

  const handleDownload = async (order) => {
    setDownloading(order.id)
    try {
      const d = buildPDFData(order, order._driver, order._cust, order._vehicle)
      downloadPDF(d)
    } catch(e) { alert('PDF error: '+e.message) }
    setDownloading(null)
  }

  const filtered = orders.filter(o => {
    if (!search) return true
    const t = search.toLowerCase()
    return o._cust?.full_name?.toLowerCase().includes(t) ||
      o.order_reference?.toLowerCase().includes(t) ||
      o.service_type?.toLowerCase().includes(t) ||
      o.status?.toLowerCase().includes(t)
  })

  const totalRevenue = orders.reduce((a,o)=>a+(o.total_amount||0), 0)
  const paid = orders.filter(o=>['delivered','paid','collected_from_store'].includes(o.status))

  return (
    <div className="page-wrap" style={{ background:'#04111f' }}>
      <div className="orb orb-1"/><div className="orb orb-2"/>
      <div className="content-wrap">

        {/* Header */}
        <div className="top-header">
          <div>
            <h1 style={{ fontSize:20, fontWeight:800, color:'#fff' }}>Invoices</h1>
            <p style={{ fontSize:12, color:'rgba(255,255,255,0.4)', marginTop:2 }}>Download PDF invoices for any order</p>
          </div>
          <div style={{ background:'rgba(56,130,220,0.15)', border:'1px solid rgba(56,130,220,0.3)', borderRadius:8, padding:'4px 10px' }}>
            <span style={{ color:'#85b7eb', fontSize:10, fontWeight:700 }}>ADMIN</span>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:12, marginBottom:20 }}>
          {[
            { label:'Total Orders', val:orders.length, col:'#85b7eb' },
            { label:'Completed',    val:paid.length,   col:'#3dc47e' },
            { label:'Total Revenue',val:`R${totalRevenue.toLocaleString()}`, col:'#f5a623' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-val" style={{ color:s.col }}>{s.val}</div>
              <div className="stat-lbl">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
          {[['all','All'],['today','Today'],['week','This Week'],['month','This Month']].map(([k,l]) => (
            <button key={k} onClick={() => setFilter(k)}
              style={{ padding:'7px 16px', borderRadius:20, fontSize:12, fontWeight:700, cursor:'pointer', background: filter===k ? '#1a5fbf' : 'rgba(255,255,255,0.06)', border: filter===k ? '1px solid rgba(56,130,220,0.5)' : '1px solid rgba(255,255,255,0.1)', color: filter===k ? '#fff' : 'rgba(255,255,255,0.5)' }}>
              {l}
            </button>
          ))}
        </div>

        {/* Search */}
        <div style={{ marginBottom:16 }}>
          <input className="input-glass" value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔍  Search by customer, ref, service…"/>
        </div>

        {/* List */}
        {loading ? (
          <div style={{ display:'flex', justifyContent:'center', padding:'48px 0' }}>
            <div style={{ width:36, height:36, borderRadius:'50%', border:'3px solid rgba(56,130,220,0.2)', borderTopColor:'#3882dc', animation:'spin 0.8s linear infinite' }}/>
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass" style={{ padding:40, textAlign:'center' }}>
            <div style={{ fontSize:40, marginBottom:10 }}>📄</div>
            <div style={{ color:'rgba(255,255,255,0.4)', fontSize:13 }}>No orders found</div>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            {filtered.map(order => {
              const isOpen = expanded === order.id
              const isPaid = ['delivered','paid','collected_from_store'].includes(order.status)
              return (
                <div key={order.id} className="order-card" style={{ cursor:'pointer' }}>
                  {/* Row header */}
                  <div onClick={() => setExpanded(isOpen ? null : order.id)}
                    style={{ display:'flex', alignItems:'center', gap:12 }}>
                    {/* Service icon */}
                    <div style={{ width:42, height:42, borderRadius:12, background:'rgba(56,130,220,0.12)', border:'1px solid rgba(56,130,220,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
                      {{'washing':'👕','ironing':'🔥','tailoring':'✂️','repairs':'🧵','alterations':'📏','dry_clean':'🧼'}[order.service_type] || '📦'}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap', marginBottom:3 }}>
                        <span style={{ color:'#fff', fontWeight:700, fontSize:13 }}>
                          {order.order_reference || order.id?.slice(0,8).toUpperCase()}
                        </span>
                        <span className={`pill ${STATUS_PILL[order.status] || 'pill-gray'}`}>
                          {order.status?.replace(/_/g,' ') || 'N/A'}
                        </span>
                        <span className={`pill ${isPaid ? 'pill-green' : 'pill-amber'}`}>
                          {isPaid ? 'Paid' : 'Unpaid'}
                        </span>
                      </div>
                      <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)' }}>
                        {order._cust?.full_name || 'Customer'} · {new Date(order.created_at).toLocaleDateString('en-ZA',{day:'numeric',month:'short',year:'numeric'})}
                      </div>
                    </div>
                    <div style={{ textAlign:'right', flexShrink:0 }}>
                      <div style={{ color:'#4a90d9', fontWeight:800, fontSize:16 }}>R{order.total_amount ?? 0}</div>
                      <svg style={{ marginTop:6, transition:'transform 0.2s', transform: isOpen ? 'rotate(180deg)':'none' }} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {isOpen && (
                    <div style={{ marginTop:16, paddingTop:16, borderTop:'1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))', gap:20, marginBottom:16 }}>
                        {/* Customer */}
                        <div>
                          <div className="section-label" style={{ marginBottom:8 }}>Customer</div>
                          {[
                            ['Name',   order._cust?.full_name || 'N/A'],
                            ['Email',  order._cust?.email     || 'N/A'],
                            ['Phone',  order._cust?.phone     || 'N/A'],
                            ['ID',     order.customer_id?.slice(0,14)+'…' || 'N/A'],
                          ].map(([l,v]) => (
                            <div key={l} style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:12 }}>
                              <span style={{ color:'rgba(255,255,255,0.4)' }}>{l}</span>
                              <span style={{ color:'#fff', fontWeight:600 }}>{v}</span>
                            </div>
                          ))}
                        </div>
                        {/* Driver & vehicle */}
                        <div>
                          <div className="section-label" style={{ marginBottom:8 }}>Driver & Vehicle</div>
                          {[
                            ['Driver',   order._driver || order.driver_full_name || 'Not assigned'],
                            ['Phone',    order.driver_phone || order._vehicle?.phone || 'N/A'],
                            ['Plate',    order._vehicle?.number_plate || order.driver_number_plate || 'N/A'],
                            ['Vehicle',  [order._vehicle?.car_make||order.car_make, order._vehicle?.car_model||order.car_model, order._vehicle?.car_year||order.car_year, order._vehicle?.car_color||order.car_color].filter(Boolean).join(' ') || 'N/A'],
                          ].map(([l,v]) => (
                            <div key={l} style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:12 }}>
                              <span style={{ color:'rgba(255,255,255,0.4)' }}>{l}</span>
                              <span style={{ color:'#fff', fontWeight:600, maxWidth:'55%', textAlign:'right' }}>{v}</span>
                            </div>
                          ))}
                        </div>
                        {/* Order details */}
                        <div>
                          <div className="section-label" style={{ marginBottom:8 }}>Order Details</div>
                          {[
                            ['Service',   SVC_LABELS[order.service_type] || 'N/A'],
                            ['Amount',    `R${order.total_amount ?? 0}`],
                            ['Collection',{pickup_deliver:'Driver pickup + delivery',bring_deliver:'Customer brings + delivery',pickup_collect:'Driver pickup + store collect',bring_collect:'Customer brings & collects'}[order.collection_option]||'N/A'],
                            ['Delivery',  order.delivery_address || 'In-store'],
                            ['Date',      new Date(order.created_at).toLocaleString('en-ZA')],
                          ].map(([l,v]) => (
                            <div key={l} style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontSize:12, gap:8 }}>
                              <span style={{ color:'rgba(255,255,255,0.4)', flexShrink:0 }}>{l}</span>
                              <span style={{ color:'#fff', fontWeight:600, textAlign:'right' }}>{v}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Vehicle photo */}
                      {(order._vehicle?.car_photo_url || order.car_photo_url) && (
                        <div style={{ marginBottom:14 }}>
                          <div className="section-label" style={{ marginBottom:6 }}>Vehicle Photo</div>
                          <img src={order._vehicle?.car_photo_url || order.car_photo_url} alt="Vehicle"
                            style={{ width:'100%', maxHeight:120, objectFit:'cover', borderRadius:10, border:'1px solid rgba(255,255,255,0.1)' }}
                            onError={e => e.target.style.display='none'}/>
                        </div>
                      )}

                      {/* Download button */}
                      <button onClick={() => handleDownload(order)} disabled={downloading===order.id}
                        className="btn-glow" style={{ width:'100%', justifyContent:'center', display:'flex', alignItems:'center', gap:8, opacity: downloading===order.id ? 0.7 : 1 }}>
                        {downloading===order.id
                          ? <><div style={{ width:14, height:14, borderRadius:'50%', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', animation:'spin 0.8s linear infinite' }}/> Generating…</>
                          : <>⬇ Download PDF Invoice</>}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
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
