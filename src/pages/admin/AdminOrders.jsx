import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import BottomNav from '../../components/BottomNav'

const STATUS_LABELS = {
  paid: 'Paid',
  driver_assigned: 'Assigned',
  driver_accepted: 'Driver accepted',
  driver_en_route_pickup: 'On the way',
  driver_arrived_pickup: 'Arrived',
  clothes_collected: 'Collected',
  at_store: 'At store',
  service_in_progress: 'In progress',
  ready_for_delivery: 'Ready for delivery',
  out_for_delivery: 'Out for delivery',
  driver_en_route_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const getStatusLabel = (status) => STATUS_LABELS[status] || status || 'Pending'
const getStatusColor = (status) => {
  switch (status) {
    case 'paid': return 'bg-blue-500'
    case 'driver_assigned': return 'bg-amber-500'
    case 'driver_accepted': return 'bg-yellow-500'
    case 'driver_en_route_pickup': return 'bg-orange-500'
    case 'driver_arrived_pickup': return 'bg-green-500'
    case 'clothes_collected': return 'bg-purple-500'
    case 'at_store': return 'bg-indigo-500'
    case 'service_in_progress': return 'bg-sky-500'
    case 'ready_for_delivery': return 'bg-pink-500'
    case 'out_for_delivery': return 'bg-pink-500'
    case 'driver_en_route_delivery': return 'bg-pink-500'
    case 'delivered': return 'bg-gray-500'
    default: return 'bg-gray-500'
  }
}

export default function AdminOrders() {
  const { signOut } = useAuth()
  const [orders, setOrders] = useState([])
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [assigningOrderId, setAssigningOrderId] = useState(null)
  const [selectedDriverId, setSelectedDriverId] = useState(null)
  const [assignError, setAssignError] = useState(null)
  const [error, setError] = useState(null)

  const availableDrivers = drivers.filter((driver) => driver.is_online !== false)
  const driverOptions = availableDrivers.length > 0 ? availableDrivers : drivers

  const fetchOrders = async () => {
    setLoading(true)
    setError(null)

    const { data: ordersData, error: fetchError } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      setOrders([])
      setError(fetchError.message || 'Unable to fetch orders')
      setLoading(false)
      return
    }

    const ordersList = ordersData || []

    // Enrich with customer profiles and driver info where possible
    const customerIds = Array.from(new Set(ordersList.map(o => o.customer_id).filter(Boolean)))
    const driverIds = Array.from(new Set(ordersList.map(o => o.driver_id).filter(Boolean)))

    const [customersRes, driversRes, driverProfilesRes] = await Promise.all([
      customerIds.length > 0
        ? supabase.from('profiles').select('id, full_name, email').in('id', customerIds)
        : Promise.resolve({ data: [], error: null }),
      driverIds.length > 0
        ? supabase.from('drivers').select('id, full_name, phone, is_online, number_plate, car_make, car_model, car_year, car_color, car_photo_url').in('id', driverIds)
        : Promise.resolve({ data: [], error: null }),
      driverIds.length > 0
        ? supabase.from('profiles').select('id, full_name, phone, profile_photo_url').in('id', driverIds)
        : Promise.resolve({ data: [], error: null }),
    ])

    const customers = (customersRes.data || []).reduce((acc, c) => { acc[c.id] = c; return acc }, {})
    const profileMap = (driverProfilesRes.data || []).reduce((acc, p) => { acc[p.id] = p; return acc }, {})
    const driversMap = (driversRes.data || []).reduce((acc, d) => {
      acc[d.id] = {
        ...d,
        profile_photo_url: profileMap[d.id]?.profile_photo_url,
        phone: d.phone || profileMap[d.id]?.phone,
        full_name: d.full_name || profileMap[d.id]?.full_name,
      }
      return acc
    }, {})

    const enriched = ordersList.map(o => ({
      ...o,
      customer_profile: customers[o.customer_id] || null,
      driver_info: driversMap[o.driver_id] || null,
    }))

    setOrders(enriched)

    setLoading(false)
  }

  const fetchDrivers = async () => {
    const { data, error: driverError } = await supabase
      .from('drivers')
      .select('id, is_online')
      .order('id', { ascending: true })

    if (!driverError) {
      const driverIds = (data || []).map((driver) => driver.id).filter(Boolean)
      const { data: profiles } = driverIds.length > 0
        ? await supabase.from('profiles').select('id, full_name, phone').in('id', driverIds)
        : { data: [] }

      const profilesMap = (profiles || []).reduce((acc, profile) => {
        acc[profile.id] = profile
        return acc
      }, {})

      setDrivers(
        (data || []).map((driver) => ({
          ...driver,
          full_name: profilesMap[driver.id]?.full_name || `Driver ${driver.id?.slice(0, 8)}`,
          phone: profilesMap[driver.id]?.phone || 'No phone',
        }))
      )
    }
  }

  useEffect(() => {
    fetchOrders()
    fetchDrivers()

    const channel = supabase
      .channel('admin-orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          setOrders((prev) => prev.filter((order) => order.id !== payload.old.id))
          return
        }

        setOrders((prev) => {
          const exists = prev.some((order) => order.id === payload.new.id)
          if (exists) {
            return prev.map((order) => (order.id === payload.new.id ? payload.new : order))
          }
          return [payload.new, ...prev]
        })
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const openAssignModal = (orderId) => {
    setAssigningOrderId(orderId)
    setSelectedDriverId(null)
    setAssignError(null)
  }

  const closeAssignModal = () => {
    setAssigningOrderId(null)
    setSelectedDriverId(null)
    setAssignError(null)
  }

  const handleAssignDriver = async () => {
    if (!assigningOrderId || !selectedDriverId) {
      setAssignError('Please select a driver first.')
      return
    }

    try {
      const { data: orderData } = await supabase
        .from('orders')
        .select('*')
        .eq('id', assigningOrderId)
        .single()

      const { data: driverData } = await supabase
        .from('drivers')
        .select('id, number_plate, car_make, car_model, car_year, car_color, car_photo_url')
        .eq('id', selectedDriverId)
        .single()

      const { data: driverProfile } = await supabase
        .from('profiles')
        .select('full_name, phone, profile_photo_url')
        .eq('id', selectedDriverId)
        .single()

      const updatePayload = {
        driver_id: selectedDriverId,
        status: 'driver_assigned',
      }

      const extraPayload = {
        driver_full_name: driverProfile?.full_name || null,
        driver_phone: driverProfile?.phone || null,
        driver_profile_photo_url: driverProfile?.profile_photo_url || null,
        driver_number_plate: driverData?.number_plate || null,
        car_make: driverData?.car_make || null,
        car_model: driverData?.car_model || null,
        car_year: driverData?.car_year || null,
        car_photo_url: driverData?.car_photo_url || null,
        car_color: driverData?.car_color || null,
      }

      // Merge driver metadata into update payload (DB migration should have added these columns)
      Object.assign(updatePayload, extraPayload)

      const { error: assignErrorResponse } = await supabase
        .from('orders')
        .update(updatePayload)
        .eq('id', assigningOrderId)

      if (assignErrorResponse) {
        setAssignError(assignErrorResponse.message)
        return
      }

      await fetchOrders()
      closeAssignModal()
    } catch (e) {
      console.error('handleAssignDriver error:', e)
      setAssignError(e?.message || 'Failed to assign driver')
    }
  }

  return (
    <div className="page-wrap" style={{ background: '#04111f' }}>
      <div className="content-wrap">
        <div className="flex flex-col gap-3 mb-6">
          <div>
            <h1 className="text-white text-xl font-extrabold">Admin Orders</h1>
            <p className="text-[rgba(255,255,255,0.7)] text-sm">
              View every order from all customers. Assign drivers and track order status from here.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={fetchOrders}
              className="rounded-full border border-[rgba(255,255,255,0.12)] px-4 py-2 text-xs font-bold uppercase tracking-[1px] text-white"
            >
              Refresh orders
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div
              className="w-10 h-10 rounded-full border-2 animate-spin"
              style={{ borderColor: 'rgba(56,130,220,0.2)', borderTopColor: '#3882dc' }}
            />
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-red-500/20 bg-red-500/5 p-6 text-sm text-red-200">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-8 text-center">
            <div className="text-5xl mb-4">📦</div>
            <p className="text-white font-bold mb-2">No orders available</p>
            <p className="text-[rgba(255,255,255,0.6)]">Orders will appear here as customers place and pay for them.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-white font-bold text-sm">{order.order_reference || order.id?.slice(0, 8).toUpperCase()}</span>
                      <span className="text-[10px] uppercase tracking-[1px] text-[rgba(255,255,255,0.55)]">
                        {new Date(order.created_at).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2 text-[13px] text-[rgba(255,255,255,0.7)]">
                      <span>Customer: {order.customer_profile?.full_name || order.customer_id || 'Unknown'}</span>
                      <span>Customer ID: {order.customer_id || 'N/A'}</span>
                      <span>Service: {order.service_type?.replace('_', ' ') || 'Unknown'}</span>
                      <span>Amount: R{order.total_amount ?? 0}</span>
                    </div>
                    {order.delivery_address && (
                      <div className="text-[13px] text-[rgba(255,255,255,0.65)]">
                        📍 {order.delivery_address}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-3 sm:items-end">
                    <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[1px] text-white ${getStatusColor(order.status)}`}>
                      {getStatusLabel(order.status)}
                    </span>
                    <div className="text-[13px] text-[rgba(255,255,255,0.7)] text-right">
                      Driver: {order.driver_info?.full_name || order.driver_full_name || (order.driver_id ? 'Assigned' : 'Unassigned')}
                    </div>
                    {order.driver_info?.profile_photo_url || order.driver_profile_photo_url ? (
                      <div className="mt-2 flex justify-end">
                        <img
                          src={order.driver_info?.profile_photo_url || order.driver_profile_photo_url}
                          alt="Driver profile"
                          className="w-12 h-12 rounded-full object-cover"
                        />
                      </div>
                    ) : null}
                    {order.driver_info?.phone || order.driver_phone ? (
                      <div className="text-[12px] text-[rgba(255,255,255,0.55)] text-right">
                        {order.driver_info?.phone || order.driver_phone}
                      </div>
                    ) : null}
                    {order.driver_info ? (
                      <div className="text-[12px] text-[rgba(255,255,255,0.55)] text-right">
                        {[
                          order.driver_info?.number_plate || order.driver_number_plate,
                          order.driver_info?.car_make || order.car_make,
                          order.driver_info?.car_model || order.car_model,
                          order.driver_info?.car_year || order.car_year,
                        ].filter(Boolean).join(' · ')}
                      </div>
                    ) : null}
                    {order.driver_info?.car_photo_url || order.car_photo_url ? (
                      <div className="mt-2 text-right">
                        <img
                          src={order.driver_info?.car_photo_url || order.car_photo_url}
                          alt="Driver vehicle"
                          className="w-24 h-16 object-cover rounded-xl mx-auto"
                        />
                      </div>
                    ) : null}
                    {order.collection_option !== 'bring_collect' && (!order.driver_id || order.status === 'paid') && (
                      <button
                        onClick={() => openAssignModal(order.id)}
                        className="rounded-full bg-[#1a5fbf] px-4 py-2 text-xs font-bold uppercase tracking-[1px] text-white"
                      >
                        Assign driver
                      </button>
                    )}
                    {order.collection_option === 'bring_collect' && !order.driver_id && (
                      <div className="text-[11px] text-[rgba(255,255,255,0.55)] text-right">
                        Customer will bring and collect from store — no driver assignment required.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {assigningOrderId && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-[rgba(255,255,255,0.1)] bg-[#061427] p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-white text-lg font-extrabold">Assign Driver</h2>
                <p className="text-[rgba(255,255,255,0.65)] text-sm">Choose from available drivers for this order.</p>
              </div>
              <button
                onClick={closeAssignModal}
                className="text-[rgba(255,255,255,0.5)] hover:text-white"
                aria-label="Close assignment dialog"
              >
                ✕
              </button>
            </div>

            <div className="grid gap-3 max-h-[360px] overflow-y-auto pb-2">
              {driverOptions.length === 0 ? (
                <div className="rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4 text-sm text-[rgba(255,255,255,0.65)]">
                  No drivers found. Please add drivers or refresh.
                </div>
              ) : (
                driverOptions.map((driver) => (
                  <button
                    key={driver.id}
                    onClick={() => setSelectedDriverId(driver.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${selectedDriverId === driver.id ? 'border-[#1a5fbf] bg-[#1a5fbf]/10' : 'border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)]'} `}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-white font-bold">{driver.full_name || driver.id || 'Driver'}</p>
                        <p className="text-[13px] text-[rgba(255,255,255,0.65)]">{driver.phone || (driver.is_online ? 'Online' : 'Offline')}</p>
                      </div>
                      <span className={`rounded-full px-2 py-1 text-[11px] font-bold ${driver.is_online ? 'bg-emerald-500 text-white' : 'bg-gray-600 text-white'}`}>
                        {driver.is_online ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>

            {assignError && (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-100 mb-3">
                {assignError}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
              <button
                onClick={closeAssignModal}
                className="rounded-full border border-[rgba(255,255,255,0.12)] px-4 py-2 text-xs font-bold uppercase tracking-[1px] text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAssignDriver}
                disabled={!selectedDriverId}
                className="rounded-full bg-[#1a5fbf] px-4 py-2 text-xs font-bold uppercase tracking-[1px] text-white disabled:opacity-50"
              >
                Confirm assignment
              </button>
            </div>
          </div>
        </div>
      )}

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
