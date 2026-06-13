import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

let adminDriversCache = null

const StarRating = ({ rating = 0 }) => (
  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} width="12" height="12" viewBox="0 0 24 24" fill={i <= Math.round(rating) ? '#f5a623' : 'none'} stroke="#f5a623" strokeWidth="2">
        <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26" />
      </svg>
    ))}
    <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)' }}>{rating ? rating.toFixed(1) : 'N/A'}</span>
  </div>
)

export default function AdminDrivers() {
  const { signOut } = useAuth()
  const [drivers, setDrivers] = useState(adminDriversCache || [])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(!adminDriversCache)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (adminDriversCache) {
      setDrivers(adminDriversCache)
      setLoading(false)
    }
    fetchDrivers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchDrivers = async () => {
    setLoading(true)
    setError(null)

    try {
      const [profilesResult, driverRowsResult, ordersResult, reviewsResult] = await Promise.all([
        supabase.from('profiles').select('id, full_name, phone, email, profile_photo_url').eq('role', 'driver'),
        supabase.from('drivers').select('id, is_online, profile_photo_url, car_make, car_model, car_year, car_colour, car_color, number_plate, rating, total_trips, earnings_today, car_photo_url, full_name, phone'),
        supabase.from('orders').select('driver_id, status, total_amount, created_at').neq('driver_id', null),
        supabase.from('reviews').select('id, driver_id, rating, comment, created_at').neq('driver_id', null).order('created_at', { ascending: false }),
      ])

      if (profilesResult.error) throw profilesResult.error
      if (driverRowsResult.error) throw driverRowsResult.error
      if (ordersResult.error) throw ordersResult.error
      if (reviewsResult.error) throw reviewsResult.error

      const profiles = profilesResult.data || []
      const driverRows = driverRowsResult.data || []
      const orders = ordersResult.data || []
      const reviews = reviewsResult.data || []

      const profileMap = profiles.reduce((acc, profile) => {
        if (profile?.id) acc[profile.id] = profile
        return acc
      }, {})

      const driverMap = driverRows.reduce((acc, driver) => {
        if (driver?.id) acc[driver.id] = driver
        return acc
      }, {})

      const orderStats = orders.reduce((acc, order) => {
        const driverId = order.driver_id
        if (!driverId) return acc
        const state = acc[driverId] || { assigned: 0, completed: 0, earningsToday: 0 }
        state.assigned += 1
        if (['delivered', 'collected_from_store'].includes(order.status)) {
          state.completed += 1
          const created = new Date(order.created_at)
          const isToday = created >= new Date(new Date().setHours(0, 0, 0, 0))
          if (isToday) state.earningsToday += Number(order.total_amount || 0)
        }
        acc[driverId] = state
        return acc
      }, {})

      const reviewsMap = reviews.reduce((acc, review) => {
        if (!review?.driver_id) return acc
        acc[review.driver_id] = acc[review.driver_id] || []
        acc[review.driver_id].push(review)
        return acc
      }, {})

      const ids = new Set([
        ...profiles.map((profile) => profile.id).filter(Boolean),
        ...driverRows.map((driver) => driver.id).filter(Boolean),
        ...orders.map((order) => order.driver_id).filter(Boolean),
      ])

      const mergedDrivers = Array.from(ids).map((id) => {
        const profile = profileMap[id] || {}
        const driverData = driverMap[id] || {}
        const stats = orderStats[id] || { assigned: 0, completed: 0, earningsToday: 0 }
        const driverReviews = reviewsMap[id] || []

        return {
          id,
          full_name: profile.full_name || driverData.full_name || `Driver ${id?.slice(0, 6)}`,
          phone: profile.phone || driverData.phone || 'No phone',
          email: profile.email || driverData.email || 'No email',
          profile_photo_url: driverData.profile_photo_url || profile.profile_photo_url || null,
          car_make: driverData.car_make || '',
          car_model: driverData.car_model || '',
          car_year: driverData.car_year || '',
          car_color: driverData.car_color || driverData.car_colour || '',
          number_plate: driverData.number_plate || '',
          rating: typeof driverData.rating === 'number' ? driverData.rating : 0,
          is_online: driverData.is_online || false,
          total_trips: driverData.total_trips || stats.completed || 0,
          delivered_count: stats.completed || driverData.total_trips || 0,
          assigned_orders: stats.assigned || 0,
          earnings_today: stats.earningsToday || driverData.earnings_today || 0,
          car_photo_url: driverData.car_photo_url || null,
          reviews: driverReviews,
          review_count: driverReviews.length,
        }
      })

      setDrivers(mergedDrivers)
      adminDriversCache = mergedDrivers
    } catch (err) {
      setError(err?.message || 'Unable to load driver list.')
      setDrivers([])
    } finally {
      setLoading(false)
    }
  }

  const filtered = drivers.filter((driver) => {
    const query = search.toLowerCase()
    return (
      !query ||
      driver.full_name?.toLowerCase().includes(query) ||
      driver.phone?.toLowerCase().includes(query) ||
      driver.car_make?.toLowerCase().includes(query) ||
      driver.car_model?.toLowerCase().includes(query) ||
      driver.number_plate?.toLowerCase().includes(query)
    )
  })

  const onlineCount = drivers.filter((driver) => driver.is_online).length

  return (
    <div className="page-wrap" style={{ background: '#04111f' }}>
      <div className="orb orb-1" />
      <div className="orb orb-2" />

      <div className="content-wrap" style={{ paddingBottom: 120 }}>
        <div className="top-header">
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: '#fff' }}>Driver Fleet</h1>
            <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', marginTop: 2 }}>
              All known drivers and delivery operators, including drivers detected from orders when profile rows are missing.
            </p>
          </div>
          <div style={{ background: 'rgba(56,130,220,0.15)', border: '1px solid rgba(56,130,220,0.3)', borderRadius: 8, padding: '6px 12px' }}>
            <span style={{ color: '#85b7eb', fontSize: 10, fontWeight: 700 }}>ADMIN</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 22 }}>
          {[
            { label: 'Total Drivers', value: drivers.length, color: '#85b7eb' },
            { label: 'Online Now', value: onlineCount, color: '#3dc47e' },
            { label: 'Offline', value: drivers.length - onlineCount, color: 'rgba(255,255,255,0.45)' },
            { label: 'Avg. Rating', value: drivers.length ? (drivers.reduce((sum, d) => sum + (d.rating || 0), 0) / drivers.length).toFixed(1) : 'N/A', color: '#f5a623' },
          ].map((stat) => (
            <div key={stat.label} className="stat-card" style={{ flex: '1 1 180px' }}>
              <div className="stat-val" style={{ color: stat.color }}>{stat.value}</div>
              <div className="stat-lbl">{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ position: 'relative', marginBottom: 22 }}>
          <input
            className="input-glass"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search by driver name, plate, car model or phone"
            style={{ width: '100%' }}
          />
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid rgba(56,130,220,0.2)', borderTopColor: '#3882dc', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : error ? (
          <div style={{ background: 'rgba(224,86,86,0.08)', border: '1px solid rgba(224,86,86,0.25)', borderRadius: 16, padding: 22, color: '#ffaaaa', fontSize: 13 }}>{error}</div>
        ) : filtered.length === 0 ? (
          <div className="glass" style={{ padding: 40, textAlign: 'center' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>🚗</div>
            <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: 14 }}>No drivers matched your search.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {filtered.map((driver) => (
              <div key={driver.id} style={{ borderRadius: 26, overflow: 'hidden', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 18 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
                      <div className="avatar" style={{ width: 64, height: 64, borderRadius: 18, overflow: 'hidden', background: '#0c1b34', flexShrink: 0 }}>
                        {driver.profile_photo_url ? (
                          <img src={driver.profile_photo_url} alt={driver.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <span style={{ fontSize: 24, color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%' }}>
                            {(driver.full_name || 'D')[0].toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h2 style={{ margin: 0, color: '#fff', fontSize: 18, fontWeight: 800 }}>{driver.full_name}</h2>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                          <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>{driver.email}</span>
                          <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>{driver.phone}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`pill ${driver.is_online ? 'pill-green' : 'pill-gray'}`}>
                        {driver.is_online ? 'Online' : 'Offline'}
                      </span>
                      <span className="pill pill-blue">{driver.review_count || 0} review{driver.review_count === 1 ? '' : 's'}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ flex: '1 1 150px', padding: 14, borderRadius: 18, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, marginBottom: 6 }}>Trips</div>
                      <div style={{ color: '#fff', fontSize: 16, fontWeight: 700 }}>{driver.total_trips}</div>
                    </div>
                    <div style={{ flex: '1 1 150px', padding: 14, borderRadius: 18, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, marginBottom: 6 }}>Today earnings</div>
                      <div style={{ color: '#fff', fontSize: 16, fontWeight: 700 }}>R{driver.earnings_today}</div>
                    </div>
                    <div style={{ flex: '1 1 150px', padding: 14, borderRadius: 18, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, marginBottom: 6 }}>Rating</div>
                      <div style={{ color: '#f5a623', fontSize: 16, fontWeight: 700 }}>{driver.rating ? driver.rating.toFixed(1) : 'N/A'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gap: 12 }}>
                    <div style={{ padding: 14, borderRadius: 18, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, marginBottom: 6 }}>Vehicle</div>
                      <div style={{ color: '#fff', fontSize: 14, fontWeight: 700 }}>{[driver.car_make, driver.car_model].filter(Boolean).join(' ') || 'Not set'}</div>
                      <div style={{ color: 'rgba(255,255,255,0.45)', marginTop: 6, fontSize: 13 }}>Year: {driver.car_year || 'Not set'} · Color: {driver.car_color || 'Not set'} · Plate: {driver.number_plate || 'Not set'}</div>
                    </div>
                    <div style={{ padding: 14, borderRadius: 18, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: 11, marginBottom: 6 }}>Licence</div>
                      <div style={{ color: '#fff', fontSize: 14, fontWeight: 700 }}>{driver.license_number || 'Not set'}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
