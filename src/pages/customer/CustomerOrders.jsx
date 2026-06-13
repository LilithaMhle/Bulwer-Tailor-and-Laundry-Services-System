import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import BottomNav from '../../components/BottomNav'
import BulwerChatbot from '../../components/BulwerChatbot'

const STATUS_LABELS = {
  paid: 'Paid',
  driver_assigned: 'Driver assigned',
  driver_accepted: 'Driver accepted',
  driver_en_route_pickup: 'Driver en route',
  driver_arrived_pickup: 'Driver arrived',
  clothes_collected: 'Clothes collected',
  at_store: 'At store',
  service_in_progress: 'Service in progress',
  ready_for_delivery: 'Ready for delivery',
  driver_en_route_delivery: 'Out for delivery',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  collected_from_store: 'Collected from store',
  cancelled: 'Cancelled',
}

const getStatusLabel = (status) => STATUS_LABELS[status] || status || 'Pending'

export default function CustomerOrders() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user?.id) return

    let channel = null

    const fetchOrders = async () => {
      setLoading(true)
      setError(null)

      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        setError(error.message)
        setOrders([])
      } else {
        setOrders(data || [])
      }

      setLoading(false)
    }

    fetchOrders()

    channel = supabase
      .channel(`customer-orders-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `customer_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            setOrders((prev) => prev.filter((order) => order.id !== payload.old.id))
            return
          }

          setOrders((prev) => {
            const existing = prev.some((order) => order.id === payload.new.id)
            if (existing) {
              return prev.map((order) => (order.id === payload.new.id ? payload.new : order))
            }
            return [payload.new, ...prev]
          })
        }
      )
      .subscribe()

    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [user?.id])

  return (
    <div className="page-wrap" style={{ background: '#04111f' }}>
      <div className="max-w-4xl mx-auto px-4 py-6">
        <div className="flex flex-col gap-3 mb-6">
          <div>
            <h1 className="text-white text-xl font-extrabold">My Orders</h1>
            <p className="text-[rgba(255,255,255,0.7)] text-sm">
              All past orders and the newest order should appear here immediately after payment.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate('/customer/place-order')}
              className="rounded-full bg-[#1a5fbf] py-2 px-4 text-xs font-bold uppercase tracking-[1px]"
            >
              New order
            </button>
            <button
              onClick={() => navigate('/customer/dashboard')}
              className="rounded-full border border-[rgba(255,255,255,0.12)] py-2 px-4 text-xs font-bold uppercase tracking-[1px] text-white"
            >
              Dashboard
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
          <div className="glass p-8 text-center">
            <div className="text-5xl mb-4">🧺</div>
            <p className="text-white font-bold mb-2">No orders yet</p>
            <p className="text-[rgba(255,255,255,0.6)] mb-4">
              Your paid orders will appear here as soon as they are confirmed.
            </p>
            <button
              onClick={() => navigate('/customer/place-order')}
              className="rounded-full bg-[#1a5fbf] px-5 py-3 text-sm font-bold"
            >
              Place an order
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="glass p-4"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-white font-bold text-sm">
                        {order.order_reference || order.id?.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-[10px] uppercase tracking-[1px] text-[rgba(255,255,255,0.55)]">
                        {new Date(order.created_at).toLocaleDateString('en-ZA', {
                          day: 'numeric', month: 'short', year: 'numeric'
                        })}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[12px] text-[rgba(255,255,255,0.65)]">
                      <span className="capitalize">{order.service_type?.replace('_', ' ') || 'Service'}</span>
                      <span>• R{order.total_amount ?? 0}</span>
                      {order.driver_id && <span>• Driver assigned</span>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 sm:items-end">
                    <span className="inline-flex items-center rounded-full bg-[#1a5fbf] px-3 py-1 text-[10px] font-bold uppercase tracking-[1px] text-white">
                      {getStatusLabel(order.status)}
                    </span>
                    <button
                      onClick={() => navigate(`/customer/track/${order.id}`)}
                      className="rounded-full bg-white/10 px-4 py-2 text-[12px] font-bold text-white transition hover:bg-white/15"
                    >
                      Track order
                    </button>
                  </div>
                </div>

                {order.delivery_address && (
                  <div className="mt-3 text-[13px] text-[rgba(255,255,255,0.65)]">
                    📍 {order.delivery_address}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <BulwerChatbot />
      <BottomNav />
    </div>
  )
}
