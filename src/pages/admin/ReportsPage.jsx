import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import BottomNav from '../../components/BottomNav'

// ── Tiny inline SVG bar / line charts (no external dep) ──────────────────────
function MiniBarChart({ data, color = '#3882dc', height = 80 }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
          <div
            style={{
              width: '100%',
              height: `${(d.value / max) * (height - 16)}px`,
              minHeight: 3,
              background: color,
              borderRadius: '3px 3px 0 0',
              opacity: 0.85,
            }}
          />
          <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap' }}>{d.label}</span>
        </div>
      ))}
    </div>
  )
}

function MiniDonut({ slices }) {
  // slices: [{value, color, label}]
  const total = slices.reduce((a, b) => a + b.value, 0) || 1
  let cumulative = 0
  const r = 40
  const cx = 50
  const cy = 50
  const paths = slices.map((s) => {
    const startAngle = (cumulative / total) * 2 * Math.PI - Math.PI / 2
    cumulative += s.value
    const endAngle = (cumulative / total) * 2 * Math.PI - Math.PI / 2
    const x1 = cx + r * Math.cos(startAngle)
    const y1 = cy + r * Math.sin(startAngle)
    const x2 = cx + r * Math.cos(endAngle)
    const y2 = cy + r * Math.sin(endAngle)
    const large = s.value / total > 0.5 ? 1 : 0
    return { d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`, color: s.color, label: s.label, value: s.value }
  })
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <svg width="100" height="100" viewBox="0 0 100 100">
        {paths.map((p, i) => <path key={i} d={p.d} fill={p.color} opacity={0.85} />)}
        <circle cx="50" cy="50" r="22" fill="#04111f" />
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        {slices.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <span style={{ color: 'rgba(255,255,255,0.7)' }}>{s.label}</span>
            <span style={{ color: '#4a90d9', fontWeight: 700, marginLeft: 'auto' }}>
              {total > 0 ? Math.round((s.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProgressBar({ label, value, max, color = '#3882dc', suffix = '' }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>{label}</span>
        <span style={{ fontSize: 12, color: '#4a90d9', fontWeight: 700 }}>{suffix || value}</span>
      </div>
      <div style={{ height: 7, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 4, transition: 'width 0.6s' }} />
      </div>
    </div>
  )
}

// KPI card exactly matching the project's card style
function KPICard({ label, value, sub, accent = '#4a90d9', trend }) {
  return (
    <div style={{
      background: 'rgba(56,130,220,0.1)',
      border: '1px solid rgba(56,130,220,0.2)',
      borderRadius: 14,
      padding: '16px',
    }}>
      <div style={{ color: accent, fontWeight: 800, fontSize: 22, marginBottom: 4 }}>{value}</div>
      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: trend ? 6 : 0 }}>{label}</div>
      {sub && <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10 }}>{sub}</div>}
      {trend && (
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 6,
          background: trend > 0 ? 'rgba(56,200,100,0.15)' : 'rgba(220,56,56,0.15)',
          border: `1px solid ${trend > 0 ? 'rgba(56,200,100,0.3)' : 'rgba(220,56,56,0.3)'}`,
          borderRadius: 20, padding: '2px 8px', fontSize: 10, fontWeight: 700,
          color: trend > 0 ? '#56c864' : '#e05656',
        }}>
          {trend > 0 ? '▲' : '▼'} {Math.abs(trend)}% vs last period
        </div>
      )}
    </div>
  )
}

const SERVICE_COLORS = {
  washing: '#3882dc',
  ironing: '#f5a623',
  tailoring: '#7b61ff',
  repairs: '#50c8a8',
  alterations: '#e05656',
  dry_clean: '#4ecdc4',
}

const SERVICE_LABELS = {
  washing: 'Washing',
  ironing: 'Ironing',
  tailoring: 'Tailoring',
  repairs: 'Repairs',
  alterations: 'Alterations',
  dry_clean: 'Dry Clean',
}

const fmt = (amount) =>
  new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(amount)

export default function ReportsPage() {
  const { signOut } = useAuth()
  const [timeRange, setTimeRange] = useState('month')
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    completedDeliveries: 0,
    activeCustomers: 0,
    avgOrderValue: 0,
    serviceBreakdown: {},
    dailyRevenue: [],
    driverPerformance: [],
    prevPeriodRevenue: 0,
    prevPeriodOrders: 0,
  })

  useEffect(() => {
    fetchData()
  }, [timeRange])

  const fetchData = async () => {
    setLoading(true)
    const now = new Date()
    let startDate, prevStart, prevEnd

    if (timeRange === 'week') {
      startDate = new Date(now.getTime() - 7 * 86400000)
      prevStart = new Date(now.getTime() - 14 * 86400000)
      prevEnd = startDate
    } else if (timeRange === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      prevEnd = startDate
    } else if (timeRange === 'quarter') {
      const qStart = Math.floor(now.getMonth() / 3) * 3
      startDate = new Date(now.getFullYear(), qStart, 1)
      prevStart = new Date(now.getFullYear(), qStart - 3, 1)
      prevEnd = startDate
    } else {
      startDate = new Date(now.getFullYear(), 0, 1)
      prevStart = new Date(now.getFullYear() - 1, 0, 1)
      prevEnd = startDate
    }

    const [{ data: orders }, { data: prevOrders }, { data: allOrders }] = await Promise.all([
      supabase.from('orders').select('*').gte('created_at', startDate.toISOString()),
      supabase.from('orders').select('total_amount').gte('created_at', prevStart.toISOString()).lt('created_at', prevEnd.toISOString()),
      supabase.from('orders').select('customer_id').gte('created_at', startDate.toISOString()),
    ])

    const list = orders || []
    const paid = list.filter((o) => o.status === 'paid' || o.status === 'delivered')
    const totalRevenue = paid.reduce((s, o) => s + (o.total_amount || 0), 0)
    const prevRevenue = (prevOrders || []).reduce((s, o) => s + (o.total_amount || 0), 0)
    const completedDeliveries = list.filter((o) => o.status === 'delivered').length
    const activeCustomers = new Set((allOrders || []).map((o) => o.customer_id).filter(Boolean)).size
    const avgOrderValue = list.length > 0 ? totalRevenue / list.length : 0

    // Service breakdown
    const svcBreak = {}
    list.forEach((o) => {
      const s = o.service_type || 'other'
      if (!svcBreak[s]) svcBreak[s] = { count: 0, revenue: 0 }
      svcBreak[s].count++
      svcBreak[s].revenue += o.total_amount || 0
    })

    // Daily revenue last 14 days
    const daily = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000)
      const dayStr = d.toISOString().slice(0, 10)
      const dayRev = list
        .filter((o) => o.created_at?.slice(0, 10) === dayStr)
        .reduce((s, o) => s + (o.total_amount || 0), 0)
      daily.push({ label: d.getDate().toString(), value: dayRev })
    }

    // Driver performance
    const driverStats = {}
    list.forEach((o) => {
      if (o.driver_id) {
        if (!driverStats[o.driver_id]) driverStats[o.driver_id] = { orders: 0, revenue: 0 }
        driverStats[o.driver_id].orders++
        driverStats[o.driver_id].revenue += o.total_amount || 0
      }
    })
    const driverIds = Object.keys(driverStats)
    let driverPerformance = []
    if (driverIds.length > 0) {
      const { data: profiles } = await supabase.from('profiles').select('id,full_name').in('id', driverIds)
      driverPerformance = (profiles || []).map((p) => ({
        name: p.full_name || `Driver ${p.id.slice(0, 6)}`,
        orders: driverStats[p.id]?.orders || 0,
        revenue: driverStats[p.id]?.revenue || 0,
      }))
    }

    const revTrend = prevRevenue > 0 ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100) : 0
    const ordTrend = prevOrders?.length > 0 ? Math.round(((list.length - prevOrders.length) / prevOrders.length) * 100) : 0

    setMetrics({
      totalRevenue, totalOrders: list.length, completedDeliveries,
      activeCustomers, avgOrderValue, serviceBreakdown: svcBreak,
      dailyRevenue: daily, driverPerformance,
      prevPeriodRevenue: prevRevenue, prevPeriodOrders: prevOrders?.length || 0,
      revTrend, ordTrend,
    })
    setLoading(false)
  }

  // Predictive: simple linear extrapolation from daily data
  const lastHalf = metrics.dailyRevenue.slice(-7).map((d) => d.value)
  const firstHalf = metrics.dailyRevenue.slice(0, 7).map((d) => d.value)
  const avgRecent = lastHalf.reduce((a, b) => a + b, 0) / 7
  const avgEarly = firstHalf.reduce((a, b) => a + b, 0) / 7
  const dailyGrowthRate = avgEarly > 0 ? (avgRecent - avgEarly) / avgEarly : 0
  const predictedNextMonth = Math.max(0, Math.round(avgRecent * 30 * (1 + dailyGrowthRate)))
  const predictedNextOrders = Math.max(0, Math.round((metrics.totalOrders / 30) * 30 * (1 + dailyGrowthRate * 0.5)))

  const svcSlices = Object.entries(metrics.serviceBreakdown).map(([k, v]) => ({
    label: SERVICE_LABELS[k] || k,
    value: v.count,
    color: SERVICE_COLORS[k] || '#888',
  }))

  const maxSvcRev = Math.max(...Object.values(metrics.serviceBreakdown).map((v) => v.revenue), 1)

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-24">
      {/* Bubbles */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />

      <div className="max-w-5xl mx-auto px-4 py-6 pb-24">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => window.history.back()} className="mr-4">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h1 className="text-white text-xl font-extrabold">BI Dashboard</h1>
            <p className="text-[rgba(255,255,255,0.4)] text-[11px] mt-0.5">Business Intelligence & Analytics</p>
          </div>
          <div className="bg-[rgba(56,130,220,0.15)] border border-[rgba(56,130,220,0.3)] rounded-md px-2 py-1">
            <span className="text-[#85b7eb] text-[10px] font-bold">Admin</span>
          </div>
        </div>

        {/* Time range */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {[
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
            { id: 'quarter', label: 'Quarter' },
            { id: 'year', label: 'This Year' },
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => setTimeRange(r.id)}
              className={`px-4 py-2 rounded-md text-sm font-bold whitespace-nowrap ${
                timeRange === r.id ? 'bg-[#1a5fbf] text-white' : 'bg-[rgba(255,255,255,0.1)] text-[rgba(255,255,255,0.6)]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: 'rgba(56,130,220,0.2)', borderTopColor: '#3882dc' }} />
          </div>
        ) : (
          <>
            {/* ── KPI Cards ─────────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
              <KPICard label="Total Revenue" value={fmt(metrics.totalRevenue)} trend={metrics.revTrend} />
              <KPICard label="Total Orders" value={metrics.totalOrders} trend={metrics.ordTrend} />
              <KPICard label="Completed Deliveries" value={metrics.completedDeliveries} accent="#56c864" />
              <KPICard label="Active Customers" value={metrics.activeCustomers} accent="#f5a623" />
              <KPICard label="Avg Order Value" value={fmt(metrics.avgOrderValue)} />
            </div>

            {/* ── Predictive Insights ────────────────────────────────── */}
            <div
              className="mb-6 rounded-xl p-4"
              style={{ background: 'linear-gradient(135deg,rgba(26,95,191,0.25),rgba(56,130,220,0.1))', border: '1px solid rgba(56,130,220,0.3)' }}
            >
              <div className="flex items-center gap-2 mb-3">
                <span style={{ fontSize: 18 }}>🔮</span>
                <span className="text-white font-bold text-sm">Predictive Insights</span>
                <span className="text-[rgba(255,255,255,0.4)] text-[10px] ml-auto">Based on recent trend</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div style={{ background: 'rgba(56,130,220,0.12)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ color: '#4a90d9', fontWeight: 800, fontSize: 20 }}>{fmt(predictedNextMonth)}</div>
                  <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 }}>Predicted Revenue Next Month</div>
                  <div style={{ color: dailyGrowthRate >= 0 ? '#56c864' : '#e05656', fontSize: 10, marginTop: 4 }}>
                    {dailyGrowthRate >= 0 ? '▲' : '▼'} {Math.abs(Math.round(dailyGrowthRate * 100))}% growth trend
                  </div>
                </div>
                <div style={{ background: 'rgba(56,130,220,0.12)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ color: '#f5a623', fontWeight: 800, fontSize: 20 }}>{predictedNextOrders}</div>
                  <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 }}>Predicted Orders Next Month</div>
                  <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10, marginTop: 4 }}>Avg {(metrics.totalOrders / 30).toFixed(1)} orders/day</div>
                </div>
                <div style={{ background: 'rgba(56,130,220,0.12)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ color: '#7b61ff', fontWeight: 800, fontSize: 20 }}>
                    {Object.entries(metrics.serviceBreakdown).sort((a, b) => b[1].count - a[1].count)[0]
                      ? SERVICE_LABELS[Object.entries(metrics.serviceBreakdown).sort((a, b) => b[1].count - a[1].count)[0][0]] || 'N/A'
                      : 'N/A'}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 11, marginTop: 2 }}>Top Performing Service</div>
                  <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10, marginTop: 4 }}>Highest order volume</div>
                </div>
              </div>
            </div>

            {/* ── Charts row ─────────────────────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Daily Revenue Bar */}
              <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, padding: 16 }}>
                <div className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3">Daily Revenue (Last 14 days)</div>
                <MiniBarChart data={metrics.dailyRevenue} color="#3882dc" height={90} />
              </div>

              {/* Service Mix Donut */}
              <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, padding: 16 }}>
                <div className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3">Orders by Service Type</div>
                {svcSlices.length > 0 ? (
                  <MiniDonut slices={svcSlices} />
                ) : (
                  <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, textAlign: 'center', paddingTop: 24 }}>No data for this period</p>
                )}
              </div>
            </div>

            {/* ── Service Revenue Breakdown ──────────────────────────── */}
            <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, padding: 16, marginBottom: 20 }}>
              <div className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">Service Revenue Breakdown</div>
              {Object.entries(metrics.serviceBreakdown).length > 0 ? (
                Object.entries(metrics.serviceBreakdown)
                  .sort((a, b) => b[1].revenue - a[1].revenue)
                  .map(([svc, data]) => (
                    <ProgressBar
                      key={svc}
                      label={`${SERVICE_LABELS[svc] || svc}  (${data.count} orders)`}
                      value={data.revenue}
                      max={maxSvcRev}
                      color={SERVICE_COLORS[svc] || '#3882dc'}
                      suffix={fmt(data.revenue)}
                    />
                  ))
              ) : (
                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>No service data for this period.</p>
              )}
            </div>

            {/* ── Driver Performance ─────────────────────────────────── */}
            <div style={{ marginBottom: 24 }}>
              <div className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">Driver Performance</div>
              {metrics.driverPerformance.length > 0 ? (
                <div className="space-y-3">
                  {metrics.driverPerformance
                    .sort((a, b) => b.orders - a.orders)
                    .map((driver, i) => (
                      <div key={i} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, padding: '12px 14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ width: 28, height: 28, borderRadius: '50%', background: '#1a5fbf', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: '#fff' }}>
                              {driver.name[0]}
                            </div>
                            <span style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>{driver.name}</span>
                          </div>
                          <span style={{ color: '#4a90d9', fontWeight: 800 }}>{fmt(driver.revenue)}</span>
                        </div>
                        <ProgressBar label="" value={driver.orders} max={Math.max(...metrics.driverPerformance.map((d) => d.orders), 1)} color="#50c8a8" suffix={`${driver.orders} deliveries`} />
                      </div>
                    ))}
                </div>
              ) : (
                <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, padding: 24, textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>
                  No driver delivery data for this period.
                </div>
              )}
            </div>

            {/* ── Analytical Insight ─────────────────────────────────── */}
            <div style={{ background: 'rgba(56,130,220,0.07)', border: '1px solid rgba(56,130,220,0.2)', borderRadius: 14, padding: 16 }}>
              <div className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3">📊 Management Insight Summary</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
                  <span style={{ color: '#4a90d9', fontWeight: 700 }}>What happened: </span>
                  {metrics.totalOrders} orders placed this period, generating {fmt(metrics.totalRevenue)} in revenue. {metrics.completedDeliveries} deliveries were completed successfully.
                </p>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
                  <span style={{ color: '#f5a623', fontWeight: 700 }}>Why it happened: </span>
                  {metrics.revTrend > 0
                    ? `Revenue grew ${metrics.revTrend}% compared to the previous period, suggesting increased demand and customer retention.`
                    : metrics.revTrend < 0
                    ? `Revenue declined ${Math.abs(metrics.revTrend)}% vs previous period — consider targeted promotions to re-engage customers.`
                    : 'Revenue is stable compared to the previous period.'}
                </p>
                <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
                  <span style={{ color: '#56c864', fontWeight: 700 }}>What to expect: </span>
                  Based on current trends, next month is projected at {fmt(predictedNextMonth)} revenue with approximately {predictedNextOrders} orders.
                </p>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Logout */}
      <button
        onClick={signOut}
        className="fixed bottom-24 left-4 w-20 h-12 rounded-full bg-red-600 flex items-center justify-center shadow-lg gap-1 z-[200]"
        title="Logout"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16,17 21,12 16,7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        <span className="text-white text-xs font-bold">Logout</span>
      </button>

      <BottomNav />
    </div>
  )
}
