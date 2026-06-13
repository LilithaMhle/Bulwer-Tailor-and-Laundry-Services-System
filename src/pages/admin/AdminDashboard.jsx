import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import BottomNav from '../../components/BottomNav'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    totalRevenue: 0,
    activeDrivers: 0
  })
  const [recentOrders, setRecentOrders] = useState([])
  const [liveOrders, setLiveOrders] = useState([])
  const [assigningOrderId, setAssigningOrderId] = useState(null)
  const [selectedDriverId, setSelectedDriverId] = useState(null)
  const [availableDriversList, setAvailableDriversList] = useState([])
  const [driverSearch, setDriverSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Get total orders
        const { count: totalOrders } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })

        // Get active orders (not delivered)
        const { count: activeOrders } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .neq('status', 'delivered')

        // Get total revenue
        const { data: revenueData } = await supabase
          .from('orders')
          .select('total_amount')
          .eq('status', 'paid')

        const totalRevenue = revenueData?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0

        // Get active drivers
        const { count: activeDrivers } = await supabase
          .from('drivers')
          .select('*', { count: 'exact', head: true })
          .eq('is_online', true)

        setStats({
          totalOrders: totalOrders || 0,
          activeOrders: activeOrders || 0,
          totalRevenue,
          activeDrivers: activeDrivers || 0
        })
        try { localStorage.setItem('admin_stats', JSON.stringify({ totalOrders: totalOrders || 0, activeOrders: activeOrders || 0, totalRevenue, activeDrivers: activeDrivers || 0 })) } catch (e) {}
      } catch (err) {
        console.error('Error fetching stats:', err)
      }
    }

    const fetchRecentOrders = async () => {
      try {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(5)

        setRecentOrders(data || [])
        try { localStorage.setItem('admin_recentOrders', JSON.stringify(data || [])) } catch (e) {}
      } catch (err) {
        console.error('Error fetching recent orders:', err)
      }
    }

    const fetchLiveOrders = async () => {
      try {
        const { data } = await supabase
          .from('orders')
          .select('*')
          .in('status', ['paid', 'driver_assigned', 'driver_accepted', 'driver_en_route_pickup', 'driver_arrived_pickup', 'clothes_collected', 'at_store', 'service_in_progress', 'ready_for_delivery', 'out_for_delivery', 'driver_en_route_delivery'])
          .order('created_at', { ascending: false })

        setLiveOrders(data || [])
        try { localStorage.setItem('admin_liveOrders', JSON.stringify(data || [])) } catch (e) {}
      } catch (err) {
        console.error('Error fetching live orders:', err)
      }
    }

    // Initial fetch
    const loadInitial = async () => {
      setIsLoading(true)
      await Promise.all([fetchStats(), fetchRecentOrders(), fetchLiveOrders()])
      setIsLoading(false)
    }
    
    // Load cached state quickly while fetching
    try {
      const cachedStats = JSON.parse(localStorage.getItem('admin_stats') || 'null')
      const cachedRecent = JSON.parse(localStorage.getItem('admin_recentOrders') || 'null')
      const cachedLive = JSON.parse(localStorage.getItem('admin_liveOrders') || 'null')
      if (cachedStats) setStats(cachedStats)
      if (cachedRecent) setRecentOrders(cachedRecent)
      if (cachedLive) setLiveOrders(cachedLive)
    } catch (e) {}

    loadInitial()

    // Subscribe to real-time changes
    const ordersChannel = supabase
      .channel('admin-orders-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          // Refetch on any change
          fetchStats()
          fetchLiveOrders()
        }
      )
      .subscribe()

    const driversChannel = supabase
      .channel('admin-drivers-online')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'drivers' },
        () => {
          // Refetch stats on driver changes
          fetchStats()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(ordersChannel)
      supabase.removeChannel(driversChannel)
    }
  }, [])


  const assignDriver = async (orderId) => {
    const { data: drivers, error: driversError } = await supabase
      .from('drivers')
      .select('id, is_online')
      .eq('is_online', true)

    if (driversError) {
      setAvailableDriversList([])
      setAssigningOrderId(orderId)
      setSelectedDriverId(null)
      setDriverSearch('')
      return
    }

    const driverIds = drivers?.map((driver) => driver.id).filter(Boolean) || []
    const { data: profiles } = driverIds.length > 0
      ? await supabase.from('profiles').select('id, full_name, phone').in('id', driverIds)
      : { data: [] }

    const profilesMap = (profiles || []).reduce((acc, profile) => {
      acc[profile.id] = profile
      return acc
    }, {})

    const enrichedDrivers = (drivers || []).map((driver) => ({
      ...driver,
      full_name: profilesMap[driver.id]?.full_name || `Driver ${driver.id?.slice(0, 8)}`,
      phone: profilesMap[driver.id]?.phone || 'No phone',
    }))

    setAvailableDriversList(enrichedDrivers)
    setAssigningOrderId(orderId)
    setSelectedDriverId(null)
    setDriverSearch('')
  }

  const confirmAssignDriver = async () => {
    if (!assigningOrderId || !selectedDriverId) return

    const { error } = await supabase
      .from('orders')
      .update({
        driver_id: selectedDriverId,
        status: 'driver_assigned'
      })
      .eq('id', assigningOrderId)

    if (!error) {
      setAssigningOrderId(null)
      setSelectedDriverId(null)

      // Refresh live orders
      const { data } = await supabase
        .from('orders')
        .select('*')
          .in('status', ['paid', 'driver_assigned', 'driver_accepted', 'driver_en_route_pickup', 'driver_arrived_pickup', 'clothes_collected', 'at_store', 'ready_for_delivery', 'out_for_delivery', 'driver_en_route_delivery'])
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': return 'bg-blue-500'
      case 'driver_assigned': return 'bg-amber-500'
      case 'driver_accepted': return 'bg-cyan-500'
      case 'driver_en_route_pickup': return 'bg-yellow-500'
      case 'driver_arrived_pickup': return 'bg-yellow-600'
      case 'clothes_collected': return 'bg-purple-500'
      case 'at_store': return 'bg-indigo-500'
      case 'service_in_progress': return 'bg-sky-500'
      case 'ready_for_delivery': return 'bg-pink-500'
      case 'out_for_delivery': return 'bg-orange-500'
      case 'delivered': return 'bg-green-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusText = (status) => {
    switch (status) {
      case 'paid': return 'Paid'
      case 'driver_assigned': return 'Driver Assigned'
      case 'driver_accepted': return 'Driver Accepted'
      case 'driver_en_route_pickup': return 'On Way to Pickup'
      case 'driver_arrived_pickup': return 'Arrived at Pickup'
      case 'clothes_collected': return 'Collected'
      case 'at_store': return 'At Store'
      case 'service_in_progress': return 'Service In Progress'
      case 'ready_for_delivery': return 'Ready for Delivery'
      case 'out_for_delivery': return 'Out for Delivery'
      case 'delivered': return 'Delivered'
      default: return status
    }
  }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden">
      {/* Floating bubble decorations */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="content-wrap">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-white text-xl font-extrabold">Admin Dashboard</h1>
          <div className="bg-[rgba(56,130,220,0.15)] border border-[rgba(56,130,220,0.3)] rounded-md px-2 py-1">
            <span className="text-[#85b7eb] text-[10px] font-bold">Admin</span>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-[rgba(56,130,220,0.1)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4">
            <div className="text-[#4a90d9] font-extrabold text-2xl mb-1">{stats.totalOrders}</div>
            <div className="text-[rgba(255,255,255,0.6)] text-sm">Total Orders</div>
          </div>
          <div className="bg-[rgba(56,130,220,0.1)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4">
            <div className="text-[#4a90d9] font-extrabold text-2xl mb-1">{stats.activeOrders}</div>
            <div className="text-[rgba(255,255,255,0.6)] text-sm">Active Orders</div>
          </div>
          <div className="bg-[rgba(56,130,220,0.1)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4">
            <div className="text-[#4a90d9] font-extrabold text-2xl mb-1">R{stats.totalRevenue}</div>
            <div className="text-[rgba(255,255,255,0.6)] text-sm">Total Revenue</div>
          </div>
          <div className="bg-[rgba(56,130,220,0.1)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4">
            <div className="text-[#4a90d9] font-extrabold text-2xl mb-1">{stats.activeDrivers}</div>
            <div className="text-[rgba(255,255,255,0.6)] text-sm">Active Drivers</div>
          </div>
        </div>

        {/* Navigation buttons */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <button
            onClick={() => navigate('/admin/invoices')}
            className="bg-[rgba(56,130,220,0.1)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4 text-left hover:bg-[rgba(56,130,220,0.15)] transition-colors"
          >
            <div className="text-white font-bold text-lg mb-1">📄 Invoices</div>
            <div className="text-[rgba(255,255,255,0.6)] text-sm">Manage billing & receipts</div>
          </button>
          <button
            onClick={() => navigate('/admin/reports')}
            className="bg-[rgba(56,130,220,0.1)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4 text-left hover:bg-[rgba(56,130,220,0.15)] transition-colors"
          >
            <div className="text-white font-bold text-lg mb-1">📊 Reports</div>
            <div className="text-[rgba(255,255,255,0.6)] text-sm">Analytics & insights</div>
          </button>
        </div>

        {/* Live orders section */}
        <div className="mb-8">
          <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">Live Orders</h2>
          <div className="space-y-3">
            {liveOrders.map((order) => (
              <div key={order.id} className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.09)] rounded-xl p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="text-white font-bold text-sm mb-1">{order.order_reference}</div>
                    <div className="text-[rgba(255,255,255,0.6)] text-xs">{order.service_type}</div>
                    <div className="text-[rgba(255,255,255,0.7)] text-xs mt-1">
                      {new Date(order.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)} text-white`}>
                    {getStatusText(order.status)}
                  </div>
                </div>

                {order.address && (
                  <div className="text-[rgba(255,255,255,0.7)] text-xs mb-3">
                    📍 {order.address}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="text-[#4a90d9] font-extrabold">R{order.total_amount}</div>
                  {order.status === 'paid' && (
                    <button
                      onClick={() => assignDriver(order.id)}
                      className="bg-[#1a5fbf] text-white px-3 py-1 rounded-md text-xs font-bold"
                    >
                      Assign Driver
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent orders */}
        <div>
          <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-4">Recent Orders</h2>
          <div className="space-y-2">
            {recentOrders.map((order) => (
              <div key={order.id} className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.09)] rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-white font-bold text-sm">{order.order_reference}</div>
                    <div className="text-[rgba(255,255,255,0.6)] text-xs">{order.service_type}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#4a90d9] font-extrabold text-sm">R{order.total_amount}</div>
                    <div className={`text-xs font-bold ${getStatusColor(order.status)} text-white px-2 py-0.5 rounded-full mt-1`}>
                      {getStatusText(order.status)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Logout button */}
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

      {/* Assign Driver Modal */}
      {assigningOrderId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
          <div className="bg-[#0a1e3f] border border-[rgba(56,130,220,0.3)] rounded-2xl p-6 max-w-sm w-full">
            <h3 className="text-white font-bold text-lg mb-4">Assign Driver</h3>
            <div className="mb-3">
              <input
                type="text"
                value={driverSearch}
                onChange={(event) => setDriverSearch(event.target.value)}
                placeholder="Search drivers..."
                className="w-full rounded-2xl border border-[rgba(255,255,255,0.12)] bg-[#0f2b58] px-4 py-3 text-sm text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]"
              />
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto mb-4">
              {availableDriversList.filter((driver) => {
                const search = driverSearch.toLowerCase()
                return (
                  driver.full_name?.toLowerCase().includes(search) ||
                  driver.phone?.toLowerCase().includes(search) ||
                  driver.id?.toLowerCase().includes(search)
                )
              }).length > 0 ? (
                availableDriversList
                  .filter((driver) => {
                    const search = driverSearch.toLowerCase()
                    return (
                      driver.full_name?.toLowerCase().includes(search) ||
                      driver.phone?.toLowerCase().includes(search) ||
                      driver.id?.toLowerCase().includes(search)
                    )
                  })
                  .map((driver) => (
                    <button
                      key={driver.id}
                      onClick={() => setSelectedDriverId(driver.id)}
                      className={`w-full p-3 rounded-lg text-left transition-colors ${
                        selectedDriverId === driver.id
                          ? 'bg-[#1a5fbf] text-white'
                          : 'bg-[rgba(255,255,255,0.05)] text-[rgba(255,255,255,0.8)] hover:bg-[rgba(56,130,220,0.2)]'
                      }`}
                    >
                      <div className="font-bold text-sm">{driver.full_name || `Driver ${driver.id?.slice(0, 8)}`}</div>
                      <div className="text-xs mt-1 text-[rgba(255,255,255,0.65)]">{driver.phone || driver.id}</div>
                    </button>
                  ))
              ) : (
                <p className="text-[rgba(255,255,255,0.5)] text-sm">No available drivers online.</p>
              )}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setAssigningOrderId(null)}
                className="flex-1 py-2 rounded-lg bg-[rgba(255,255,255,0.05)] text-[rgba(255,255,255,0.7)] font-bold text-sm"
              >
                Cancel
              </button>
              <button
                onClick={confirmAssignDriver}
                disabled={!selectedDriverId}
                className="flex-1 py-2 rounded-lg bg-[#1a5fbf] text-white font-bold text-sm disabled:opacity-50"
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  )
}
