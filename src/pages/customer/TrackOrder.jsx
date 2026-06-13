import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { useLiveDriverLocation } from '../../hooks/useDriverLocation'
import BottomNav from '../../components/BottomNav'

const STATUS_STEPS = [
  { key: 'paid',                     label: 'Order placed & paid' },
  { key: 'driver_assigned',          label: 'Driver assigned' },
  { key: 'driver_accepted',          label: 'Driver accepted your order' },
  { key: 'driver_en_route_pickup',   label: 'Driver on the way to you' },
  { key: 'driver_arrived_pickup',    label: 'Driver arrived at your location' },
  { key: 'clothes_collected',        label: 'Clothes collected — heading to store' },
  { key: 'at_store',                 label: 'At the store' },
  { key: 'service_in_progress',      label: 'Service in progress' },
  { key: 'ready_for_delivery',       label: 'Ready for delivery' },
  { key: 'driver_en_route_delivery', label: 'Out for delivery back to you' },
  { key: 'delivered',                label: 'Delivered ✓' },
]

const STATUS_ORDER = STATUS_STEPS.map((s) => s.key)

function getStepState(stepKey, currentStatus) {
  const stepIdx    = STATUS_ORDER.indexOf(stepKey)
  const currentIdx = STATUS_ORDER.indexOf(currentStatus)
  if (currentIdx === -1) return stepIdx === 0 ? 'active' : 'pending'
  if (stepIdx < currentIdx)  return 'done'
  if (stepIdx === currentIdx) return 'active'
  return 'pending'
}

const driverIcon = L.divIcon({
  className: 'driver-location-marker',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#1a5fbf;border:3px solid white;box-shadow:0 0 0 8px rgba(56,130,220,0.2);"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

function MapAutoCenter({ position }) {
  const map = useMap()
  useEffect(() => {
    if (position) {
      map.setView(position, map.getZoom(), { animate: true })
    }
  }, [map, position])
  return null
}

function getEffectiveOrderStatus(order) {
  if (!order) return 'paid'
  const status = order.status || 'paid'
  // If a driver is already assigned but the status is still paid,
  // treat the order as driver_assigned for the tracking flow.
  if (status === 'paid' && order.driver_id) {
    return 'driver_assigned'
  }
  return status
}

function StepDot({ state }) {
  if (state === 'done') {
    return (
      <div
        className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center"
        style={{ background: 'rgba(30,100,40,0.3)', border: '1.5px solid rgba(56,160,60,0.55)' }}
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
          stroke="#97c459" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6L9 17l-5-5" />
        </svg>
      </div>
    )
  }
  if (state === 'active') {
    return (
      <div
        className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center"
        style={{ background: 'rgba(56,130,220,0.2)', border: '1.5px solid rgba(56,130,220,0.6)' }}
      >
        <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#3882dc' }} />
      </div>
    )
  }
  return (
    <div
      className="flex-shrink-0 w-7 h-7 rounded-full"
      style={{ background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.12)' }}
    />
  )
}

export default function TrackOrder() {
  // ✅ useParams — reads the id from the URL /customer/track/:orderId
  const { orderId } = useParams()
  const navigate    = useNavigate()
  const { user, loading: authLoading } = useAuth()

  const [order,   setOrder]   = useState(null)
  const [driver,  setDriver]  = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const [showReview,       setShowReview]       = useState(false)
  const [reviewRating,     setReviewRating]     = useState(5)
  const [reviewComment,    setReviewComment]    = useState('')
  const [reviewSubmitted,  setReviewSubmitted]  = useState(false)
  const [reviewLoading,    setReviewLoading]    = useState(false)

  // ── Fetch order by its actual UUID primary key ───────────────────────────
  useEffect(() => {
    if (authLoading) return
    if (!orderId) {
      setError('No order ID in the URL.')
      setLoading(false)
      return
    }
    fetchOrder()
  }, [orderId, authLoading])

  const fetchOrder = async () => {
    setLoading(true)
    setError(null)
    try {
      const { data, error: err } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .limit(1)
      if (err) {
        if (err.message === 'Results contain 0 rows') {
          throw new Error('Order not found.')
        }
        throw new Error(err.message)
      }
      if (!data || data.length === 0) throw new Error('Order not found.')

      const orderData = Array.isArray(data) ? data[0] : data

      setOrder(orderData)
      if (orderData.driver_id) await fetchDriver(orderData.driver_id)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchDriver = async (driverId) => {
    try {
      const { data: drv } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', driverId)
        .single()
      let enriched = drv || null
      if (enriched) {
        const { data: profile } = await supabase.from('profiles').select('id, full_name, phone, profile_photo_url').eq('id', driverId).single()
        if (profile) enriched = { ...enriched, full_name: profile.full_name || enriched.full_name, phone: profile.phone || enriched.phone, profile_photo_url: profile.profile_photo_url || enriched.profile_photo_url }
      }
      if (enriched) setDriver(enriched)
    } catch (e) {
      console.warn('Driver fetch failed:', e.message)
    }
  }

  // ── Realtime: listen for order status changes ────────────────────────────
  useEffect(() => {
    if (!orderId) return
    const channel = supabase
      .channel(`track-order-${orderId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
        (payload) => {
          setOrder((prev) => ({ ...prev, ...payload.new }))
          if (payload.new.driver_id && !driver) fetchDriver(payload.new.driver_id)
        }
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [orderId, driver])

  // ── Submit review ────────────────────────────────────────────────────────
  const submitReview = async () => {
    if (!order?.driver_id || !user?.id || reviewSubmitted) return
    setReviewLoading(true)
    try {
      const { error: insertErr } = await supabase.from('reviews').insert({
        order_id:   orderId,
        customer_id: user.id,
        driver_id:  order.driver_id,
        rating:     reviewRating,
        comment:    reviewComment,
      })
      if (insertErr) throw insertErr

      // Recompute driver aggregates: average rating and total trips
      const { data: reviews } = await supabase.from('reviews').select('rating').eq('driver_id', order.driver_id)
      const ratings = (reviews || []).map(r => Number(r.rating || 0))
      const avg = ratings.length ? (ratings.reduce((a,b) => a+b, 0) / ratings.length) : null

      // Count completed deliveries for total_trips
      const { data: completedOrders } = await supabase.from('orders').select('id').eq('driver_id', order.driver_id).in('status', ['delivered','collected_from_store'])
      const trips = (completedOrders || []).length

      await supabase.from('drivers').update({ rating: avg, total_trips: trips }).eq('id', order.driver_id)

      setReviewSubmitted(true)
      setShowReview(false)
    } catch (e) {
      console.error('Review error:', e.message)
    } finally {
      setReviewLoading(false)
    }
  }

  const [lastKnownLocation, setLastKnownLocation] = useState(null)
  const { location: rawDriverLocation, error: driverLocationError } = useLiveDriverLocation(order?.driver_id)
  const driverLocation = rawDriverLocation ? {
    lat: Number(rawDriverLocation.lat),
    lng: Number(rawDriverLocation.lng),
    heading: Number(rawDriverLocation.heading ?? 0),
  } : null

  useEffect(() => {
    const fetchLastKnown = async () => {
      if (!order?.driver_id) return
      try {
        const { data } = await supabase
          .from('driver_locations')
          .select('*')
        .eq('id', order.driver_id)
        if (data && data.length > 0) {
          const d = data[0]
          setLastKnownLocation({ lat: Number(d.lat), lng: Number(d.lng), heading: Number(d.heading || 0) })
        }
      } catch (e) {
        // ignore
      }
    }

    fetchLastKnown()
  }, [order?.driver_id])

  const driverName  = driver?.full_name || order?.driver_full_name || driver?.id || 'your driver'
  const firstName   = driverName.split(' ')[0]
  const isDelivered = order?.status === 'delivered' || order?.status === 'collected_from_store'
  const currentStatus = getEffectiveOrderStatus(order)
  
  // Fallback to order.car_color if driver info not fully loaded yet
  const carColor = driver?.car_colour || driver?.car_color || order?.car_color

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4"
        style={{ background: '#04111f' }}>
        <div
          className="w-10 h-10 rounded-full border-2 animate-spin"
          style={{ borderColor: 'rgba(56,130,220,0.25)', borderTopColor: '#3882dc' }}
        />
        <p className="text-[13px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Loading your order…
        </p>
      </div>
    )
  }

  // ── Error ────────────────────────────────────────────────────────────────
  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 gap-4"
        style={{ background: '#04111f' }}>
        <div className="text-5xl">⚠️</div>
        <p className="text-white font-bold text-[15px]">Could not load order</p>
        <p className="text-[13px] text-center" style={{ color: 'rgba(255,255,255,0.4)' }}>
          {error || 'Order not found.'}
        </p>
        <button
          onClick={() => navigate('/customer')}
          className="px-6 py-2 rounded-lg text-white text-[13px] font-bold mt-2"
          style={{ background: '#1a5fbf' }}
        >
          Go to Dashboard
        </button>
      </div>
    )
  }

  const effectiveLocation = driverLocation || lastKnownLocation
  const mapCenter = effectiveLocation && Number.isFinite(effectiveLocation.lat) && Number.isFinite(effectiveLocation.lng)
    ? [effectiveLocation.lat, effectiveLocation.lng]
    : null

  return (
    <div className="min-h-screen pb-28 relative overflow-hidden" style={{ background: '#04111f' }}>

      {/* Bubbles */}
      <div className="absolute top-16 right-[-60px] w-[200px] h-[200px] rounded-full pointer-events-none"
        style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
      <div className="absolute bottom-[-40px] left-[-40px] w-[160px] h-[160px] rounded-full pointer-events-none"
        style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
      <div className="absolute top-[45%] right-[8px] w-[80px] h-[80px] rounded-full pointer-events-none"
        style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />

      <div className="max-w-md mx-auto px-4 py-6 relative z-10">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/customer')}
            className="w-8 h-8 flex items-center justify-center rounded-lg flex-shrink-0"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
              stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h1 className="text-white font-extrabold text-[15px]">Track Your Order</h1>
            <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
              {order.service_type
                ? order.service_type.charAt(0).toUpperCase() + order.service_type.slice(1).replace('_', ' ')
                : 'Order'}{' '}
              · #{orderId.slice(0, 8).toUpperCase()}
            </p>
          </div>
        </div>

        {/* Map area */}
        <div className="rounded-2xl mb-5 overflow-hidden"
          style={{ background: 'rgba(10,30,70,0.7)', border: '1px solid rgba(56,130,220,0.2)' }}>
          {mapCenter ? (
            <MapContainer center={mapCenter} zoom={14} scrollWheelZoom={false} style={{ width: '100%', height: '280px' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <MapAutoCenter position={mapCenter} />
              <Marker position={mapCenter} icon={driverIcon}>
                <Popup>
                  {driverName} is here. Live driver location is streaming.
                </Popup>
              </Marker>
              <Circle
                center={mapCenter}
                pathOptions={{ color: '#1a5fbf', fillColor: 'rgba(56,130,220,0.12)', weight: 2 }}
                radius={90}
              />
            </MapContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-56 text-center px-4 py-8">
              <div className="text-4xl mb-3">🗺️</div>
              {order.driver_id ? (
                driverLocationError ? (
                  <>
                    <p className="text-[12px] mb-2" style={{ color: 'rgba(255,255,255,0.38)' }}>
                      Live driver GPS is temporarily unavailable.
                    </p>
                    <p className="text-[11px] text-red-200">{driverLocationError}</p>
                  </>
                ) : (
                  <>
                    <p className="text-[12px] mb-2" style={{ color: 'rgba(255,255,255,0.38)' }}>
                      Driver is assigned but has not enabled live location sharing yet.
                    </p>
                    <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.32)' }}>
                      We will show the map once the driver enables GPS sharing from their device.
                    </p>
                  </>
                )
              ) : (
                <p className="text-[12px]" style={{ color: 'rgba(255,255,255,0.38)' }}>
                  Live driver GPS will appear once a driver is assigned and location sharing is active.
                </p>
              )}
            </div>
          )}
        </div>

        {driverLocation && (
          <div className="rounded-2xl p-4 mb-5"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-[1.8px] mb-2" style={{ color: 'rgba(255,255,255,0.28)' }}>
                  Current driver location
                </p>
                <p className="text-white text-sm font-semibold">Live tracking is active</p>
                <p className="text-[12px] text-[rgba(255,255,255,0.65)]">
                  Lat: {driverLocation.lat.toFixed(5)}, Lng: {driverLocation.lng.toFixed(5)}
                </p>
              </div>
              <div className="rounded-full bg-[#1a5fbf] px-3 py-2 text-[11px] font-bold uppercase tracking-[1px] text-white">
                Heading {Math.round(driverLocation.heading || 0)}°
              </div>
            </div>
          </div>
        )}
        {driverLocationError && (
          <div className="rounded-2xl p-4 mb-5"
            style={{ background: 'rgba(185,28,28,0.12)', border: '1px solid rgba(185,28,28,0.25)' }}>
            <p className="text-[11px] text-red-200">Live driver tracking is temporarily unavailable.</p>
            <p className="text-[11px] text-red-100">{driverLocationError}</p>
          </div>
        )}

        {/* Traffic notice — show when driver is en route */}
        {(currentStatus === 'driver_en_route_pickup' || currentStatus === 'driver_en_route_delivery') && (
          <div
            className="rounded-xl px-4 py-3 mb-5 flex items-start gap-3"
            style={{ background: 'rgba(186,117,23,0.12)', border: '1px solid rgba(186,117,23,0.3)' }}
          >
            <span className="text-[16px] flex-shrink-0">⚠️</span>
            <p className="text-[11px] leading-relaxed" style={{ color: '#FAC775' }}>
              We apologise — traffic may cause slight delays. Your driver is taking the fastest available route.
            </p>
          </div>
        )}

        {/* Driver card */}
        {order.driver_id && (
          <div
            className="rounded-2xl p-4 mb-5"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}
          >
            <p className="text-[9px] uppercase tracking-[1.8px] mb-3"
              style={{ color: 'rgba(255,255,255,0.28)' }}>
              Your driver
            </p>

            {/* Avatar + info */}
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={{ background: '#0c447c', border: '2px solid rgba(56,130,220,0.4)' }}
              >
                {driver?.profile_photo_url ? (
                  <img src={driver.profile_photo_url} alt={driverName}
                    className="w-full h-full object-cover" />
                ) : (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none"
                    stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
                )}
              </div>
              <div>
                <p className="text-white font-bold text-[14px]">{driverName}</p>
                <p className="text-[12px] mb-1" style={{ color: 'rgba(255,255,255,0.45)' }}>
                  ★ {driver?.rating ?? '5.0'} · {driver?.total_trips ?? 0} trips
                </p>
                {driver?.number_plate && (
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded"
                    style={{ background: 'rgba(56,130,220,0.15)', border: '1px solid rgba(56,130,220,0.3)', color: '#85b7eb' }}
                  >
                    {driver.number_plate}
                  </span>
                )}
              </div>
            </div>

            {/* Car photo */}
            <div>
              <p className="text-[9px] uppercase tracking-[1.5px] mb-2"
                style={{ color: 'rgba(255,255,255,0.28)' }}>
                Vehicle — what to expect
              </p>
              <div
                className="rounded-xl overflow-hidden flex items-center justify-center mb-2"
                style={{
                  height: '100px',
                  background: 'rgba(56,130,220,0.07)',
                  border: '1px solid rgba(56,130,220,0.18)',
                }}
              >
                {driver?.car_photo_url ? (
                  <img src={driver.car_photo_url} alt="Driver car"
                    className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center">
                    <div className="text-3xl mb-1">🚗</div>
                    <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>
                      No car photo uploaded yet
                    </p>
                  </div>
                )}
              </div>
              <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.4)' }}>
                {[carColor, driver?.car_make, driver?.car_model, driver?.car_year]
                  .filter(Boolean).join(' · ')}
              </p>
            </div>
          </div>
        )}

        {/* Status timeline */}
        <div
          className="rounded-2xl p-4 mb-5"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}
        >
          <p className="text-[9px] uppercase tracking-[1.8px] mb-4"
            style={{ color: 'rgba(255,255,255,0.28)' }}>
            Order status
          </p>
          <div className="flex flex-col gap-0">
            {STATUS_STEPS.map((step, idx) => {
              const state = getStepState(step.key, currentStatus)
              const isLast = idx === STATUS_STEPS.length - 1
              return (
                <div key={step.key} className="flex items-stretch gap-3">
                  {/* Dot + connector */}
                  <div className="flex flex-col items-center">
                    <StepDot state={state} />
                    {!isLast && (
                      <div
                        className="w-[1.5px] flex-1 my-1"
                        style={{
                          background: state === 'done'
                            ? 'rgba(56,160,60,0.25)'
                            : 'rgba(255,255,255,0.08)',
                          minHeight: '18px',
                        }}
                      />
                    )}
                  </div>
                  {/* Label */}
                  <div className="pb-3 pt-0.5 flex-1">
                    <p
                      className="text-[12px] font-semibold"
                      style={{
                        color: state === 'pending'
                          ? 'rgba(255,255,255,0.28)'
                          : '#fff',
                      }}
                    >
                      {step.label}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Review section */}
        {isDelivered && order.driver_id && !reviewSubmitted && (
          <div>
            {!showReview ? (
              <button
                onClick={() => setShowReview(true)}
                className="w-full py-3 rounded-xl text-white font-bold text-[13px]"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
              >
                ★ Leave a review for {firstName}
              </button>
            ) : (
              <div
                className="rounded-2xl p-4"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}
              >
                <p className="text-white font-bold text-[13px] mb-3">Rate {firstName}</p>
                {/* Stars */}
                <div className="flex gap-2 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="text-2xl transition-transform hover:scale-110"
                      style={{ color: star <= reviewRating ? '#f5a623' : 'rgba(255,255,255,0.2)' }}
                    >
                      ★
                    </button>
                  ))}
                </div>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this driver..."
                  rows={3}
                  className="w-full rounded-lg px-3 py-2 text-white text-[12px] outline-none resize-none mb-3"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
                />
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowReview(false)}
                    className="flex-1 py-2 rounded-lg text-[13px]"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)' }}
                  >
                    Cancel
                  </button>
                  <button
                    onClick={submitReview}
                    disabled={reviewLoading}
                    className="flex-1 py-2 rounded-lg text-white font-bold text-[13px]"
                    style={{ background: '#1a5fbf' }}
                  >
                    {reviewLoading ? 'Submitting…' : 'Submit Review'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {reviewSubmitted && (
          <div
            className="rounded-xl px-4 py-3 text-center"
            style={{ background: 'rgba(30,100,40,0.2)', border: '1px solid rgba(56,160,60,0.3)' }}
          >
            <p className="text-[13px] font-bold" style={{ color: '#97c459' }}>
              ✓ Review submitted — thank you!
            </p>
          </div>
        )}

      </div>

      <BottomNav />
    </div>
  )
}
