import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import { useDriverLocation } from '../../hooks/useDriverLocation'
import BottomNav from '../../components/BottomNav'

const ACTIVE_STATUSES = [
  'driver_assigned',
  'driver_accepted',
  'driver_en_route_pickup',
  'driver_arrived_pickup',
  'clothes_collected',
  'at_store',
  'ready_for_delivery',
  'out_for_delivery',
  'driver_en_route_delivery',
  'on_way_to_customer',
  'arrived_at_customer',
]

const HISTORY_STATUSES = ['delivered', 'collected_from_store']

const getStatusText = (status) => {
  switch (status) {
    case 'driver_assigned': return 'Assigned'
    case 'driver_accepted': return 'Accepted'
    case 'driver_en_route_pickup': return 'Pickup en route'
    case 'driver_arrived_pickup': return 'Pickup arrived'
    case 'clothes_collected': return 'Collected'
    case 'at_store': return 'At store'
    case 'ready_for_delivery': return 'Ready for delivery'
    case 'out_for_delivery': return 'Delivering'
    case 'driver_en_route_delivery': return 'Delivering'
    case 'on_way_to_customer': return 'On the way'
    case 'arrived_at_customer': return 'Arrived'
    case 'delivered': return 'Delivered'
    case 'collected_from_store': return 'Collected'
    default: return status || 'Pending'
  }
}

export default function DriverDeliveries() {
  const { user } = useAuth()
  const [activeOrders, setActiveOrders] = useState([])
  const [historyOrders, setHistoryOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [driver, setDriver] = useState(null)
  const [isOnline, setIsOnline] = useState(false)

  const { location: driverLocation, error: trackingError, isTracking } = useDriverLocation({
    driverId: driver?.id || user.id,
    enabled: isOnline && Boolean(driver?.id || user.id),
  })

  useEffect(() => {
    if (!user?.id) return

    const fetchOrders = async () => {
      setLoading(true)
      try {
        const { data: activeData, error: activeError } = await supabase
          .from('orders')
          .select('*')
          .eq('driver_id', user.id)
          .in('status', ACTIVE_STATUSES)
          .order('created_at', { ascending: false })

        const { data: historyData, error: historyError } = await supabase
          .from('orders')
          .select('*')
          .eq('driver_id', user.id)
          .in('status', HISTORY_STATUSES)
          .order('created_at', { ascending: false })

        if (activeError) console.error('fetchOrders active error:', activeError)
        if (historyError) console.error('fetchOrders history error:', historyError)

        const activeList = activeData || []
        const customerIds = Array.from(new Set(activeList.map((o) => o.customer_id).filter(Boolean)))
        const { data: customerProfiles } = customerIds.length > 0
          ? await supabase.from('profiles').select('id, full_name').in('id', customerIds)
          : { data: [] }
        const profileMap = (customerProfiles || []).reduce((acc, profile) => { acc[profile.id] = profile; return acc }, {})
        setActiveOrders(activeList.map((order) => ({
          ...order,
          customer_name: profileMap[order.customer_id]?.full_name || null,
        })))
        setHistoryOrders(historyData || [])
      } catch (e) {
        console.error('fetchOrders unexpected error:', e)
        setActiveOrders([])
        setHistoryOrders([])
      } finally {
        setLoading(false)
      }
    }

    const fetchDriverData = async () => {
      try {
        const { data, error } = await supabase
          .from('drivers')
          .select('*')
          .eq('id', user.id)
          .single()

        if (error) {
          console.error('fetchDriverData error:', error)
          return
        }
        if (data) {
          setDriver(data)
          setIsOnline(data.is_online || false)
        }
      } catch (e) {
        console.error('fetchDriverData unexpected error:', e)
      }
    }

    fetchOrders()
    fetchDriverData()
  }, [user?.id])

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-20">
      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-white text-xl font-extrabold mb-2">Driver Deliveries</h1>
          <p className="text-[rgba(255,255,255,0.6)] text-sm">
            Your assigned delivery tasks are shown here. Completed delivery history appears below.
          </p>
        </div>
        {driver && (
          <div className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4 mb-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[9px] uppercase tracking-[1.8px] mb-2" style={{ color: 'rgba(255,255,255,0.28)' }}>
                  Live location broadcasting
                </p>
                <p className="text-white text-sm font-semibold">{isTracking ? 'Sending GPS updates' : 'Location sharing inactive'}</p>
                <p className="text-[11px] text-[rgba(255,255,255,0.6)]">
                  {isTracking
                    ? `Last known position: ${driverLocation?.lat?.toFixed(5) || '–'}, ${driverLocation?.lng?.toFixed(5) || '–'}`
                    : 'Go online on your dashboard to start live tracking.'}
                </p>
              </div>
              {trackingError && (
                <div className="rounded-full bg-red-600 px-3 py-1 text-[10px] font-bold text-white">
                  {trackingError}
                </div>
              )}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 rounded-full border-2 animate-spin" style={{ borderColor: 'rgba(56,130,220,0.2)', borderTopColor: '#3882dc' }} />
          </div>
        ) : (
          <div className="space-y-8">
            <section>
              <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">Assigned Deliveries</h2>
              {activeOrders.length === 0 ? (
                <div className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-8 text-center text-[rgba(255,255,255,0.6)]">
                  No active delivery tasks yet. Get online to receive assignments.
                </div>
              ) : (
                <div className="space-y-4">
                  {activeOrders.map((order) => (
                    <div key={order.id} className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="text-white font-bold text-sm">{order.order_reference || order.id?.slice(0, 8).toUpperCase()}</div>
                          <div className="text-[rgba(255,255,255,0.6)] text-xs">{order.service_type?.replace('_', ' ') || 'Service'}</div>
                        </div>
                        <span className="rounded-full bg-[#1a5fbf] px-3 py-1 text-[10px] font-bold uppercase tracking-[1px] text-white">
                          {getStatusText(order.status)}
                        </span>
                      </div>
                      {order.delivery_address && (
                        <div className="mt-3 text-[rgba(255,255,255,0.7)] text-xs">📍 {order.delivery_address}</div>
                      )}
                      <div className="mt-3 text-[rgba(255,255,255,0.65)] text-[13px] flex flex-wrap gap-3">
                        <span>Customer: {order.customer_name || order.customer_id}</span>
                        <span>Total: R{order.total_amount ?? 0}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">Delivery History</h2>
              {historyOrders.length === 0 ? (
                <div className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-8 text-center text-[rgba(255,255,255,0.6)]">
                  No completed deliveries yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {historyOrders.map((order) => (
                    <div key={order.id} className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="text-white font-bold text-sm">{order.order_reference || order.id?.slice(0, 8).toUpperCase()}</div>
                          <div className="text-[rgba(255,255,255,0.6)] text-xs">{order.service_type?.replace('_', ' ') || 'Service'}</div>
                        </div>
                        <span className="rounded-full bg-gray-600 px-3 py-1 text-[10px] font-bold uppercase tracking-[1px] text-white">
                          {getStatusText(order.status)}
                        </span>
                      </div>
                      {order.delivery_address && (
                        <div className="mt-3 text-[rgba(255,255,255,0.7)] text-xs">📍 {order.delivery_address}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  )
}
