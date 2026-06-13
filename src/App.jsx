import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { supabase } from './lib/supabase'
import { useDriverLocation } from './hooks/useDriverLocation'
import Splash from './pages/Splash'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ForgotPasswordConfirmation from './pages/ForgotPasswordConfirmation'
import CustomerDashboard from './pages/customer/CustomerDashboard'
import CustomerOrders from './pages/customer/CustomerOrders'
import CustomerFAQ from './components/CustomerFAQ'
import PlaceOrder from './pages/customer/PlaceOrder'
import TailoringMeasurements from './pages/customer/TailoringMeasurements'
import DeliveryOptions from './pages/customer/DeliveryOptions'
import Payment from './pages/customer/Payment'
import TrackOrder from './pages/customer/TrackOrder'
import DriverDashboard from './pages/driver/DriverDashboard'
import DriverDeliveries from './pages/driver/DriverDeliveries'
import DriverProfile from './pages/driver/DriverProfile'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminOrders from './pages/admin/AdminOrders'
import InvoicePage from './pages/admin/InvoicePage'
import ReportsPage from './pages/admin/ReportsPage'

// ─── Protected route wrapper ──────────────────────────────────────────────────
// Only blocks access if we are SURE the user is not logged in (loading = false,
// user = null). While loading is true we show a spinner — never redirect yet.
function RoleRoute({ allowedRoles, children }) {
  const { user, profile, loading, profileLoading } = useAuth()

  // Still checking session or profile — show spinner, do not redirect
  if (loading || profileLoading) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center gap-4"
        style={{ background: '#04111f' }}
      >
        <div
          className="w-10 h-10 rounded-full border-2 animate-spin"
          style={{
            borderColor: 'rgba(56,130,220,0.2)',
            borderTopColor: '#3882dc',
          }}
        />
        <p className="text-[13px]" style={{ color: 'rgba(255,255,255,0.35)' }}>
          Loading...
        </p>
      </div>
    )
  }

  // Session check done — no user at all, go to login
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // No valid profile found after loading
  if (!profile) {
    return <Navigate to="/login" replace />
  }

  // Profile loaded — check role
  if (!allowedRoles.includes(profile.role)) {
    // Wrong role — redirect to their correct dashboard
    if (profile.role === 'admin')    return <Navigate to="/admin/dashboard" replace />
    if (profile.role === 'driver')   return <Navigate to="/driver/dashboard" replace />
    if (profile.role === 'customer') return <Navigate to="/customer/dashboard" replace />
    return <Navigate to="/login" replace />
  }

  return children
}

function DriverLocationTracker() {
  const { user, profile } = useAuth()
  const [driver, setDriver] = useState(null)

  const enabled = profile?.role === 'driver' && driver?.is_online
  useDriverLocation({ driverId: user?.id, enabled })

  useEffect(() => {
    if (!user?.id || profile?.role !== 'driver') return

    const fetchDriver = async () => {
      const { data, error } = await supabase.from('drivers').select('id,is_online').eq('id', user.id).single()
      if (!error && data) setDriver(data)
    }

    fetchDriver()

    const channel = supabase
      .channel(`driver-status-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'drivers', filter: `id=eq.${user.id}` },
        (payload) => {
          if (payload?.new) setDriver(payload.new)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id, profile?.role])

  return null
}

// ─── Routes ───────────────────────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/"                          element={<Splash />} />
      <Route path="/login"                     element={<Login />} />
      <Route path="/signup"                    element={<Signup />} />
      <Route path="/forgot-password"           element={<ForgotPassword />} />
      <Route path="/forgot-password-confirmation" element={<ForgotPasswordConfirmation />} />

      {/* Customer routes */}
      <Route path="/customer" element={
        <RoleRoute allowedRoles={['customer']}>
          <Navigate to="/customer/dashboard" replace />
        </RoleRoute>
      } />
      <Route path="/customer/dashboard" element={
        <RoleRoute allowedRoles={['customer']}>
          <CustomerDashboard />
        </RoleRoute>
      } />
      <Route path="/customer/orders" element={
        <RoleRoute allowedRoles={['customer']}>
          <CustomerOrders />
        </RoleRoute>
      } />
      <Route path="/customer/place-order" element={
        <RoleRoute allowedRoles={['customer']}>
          <PlaceOrder />
        </RoleRoute>
      } />
      <Route path="/customer/tailoring-measurements" element={
        <RoleRoute allowedRoles={['customer']}>
          <TailoringMeasurements />
        </RoleRoute>
      } />
      <Route path="/customer/delivery-options" element={
        <RoleRoute allowedRoles={['customer']}>
          <DeliveryOptions />
        </RoleRoute>
      } />
      <Route path="/customer/payment" element={
        <RoleRoute allowedRoles={['customer']}>
          <Payment />
        </RoleRoute>
      } />
      <Route path="/customer/track/:orderId" element={<TrackOrder />} />
      <Route path="/customer/faq" element={
        <RoleRoute allowedRoles={['customer']}>
          <CustomerFAQ />
        </RoleRoute>
      } />

      {/* Driver routes */}
      <Route path="/driver" element={
        <RoleRoute allowedRoles={['driver']}>
          <Navigate to="/driver/dashboard" replace />
        </RoleRoute>
      } />
      <Route path="/driver/dashboard" element={
        <RoleRoute allowedRoles={['driver']}>
          <DriverDashboard />
        </RoleRoute>
      } />
      <Route path="/driver/deliveries" element={
        <RoleRoute allowedRoles={['driver']}>
          <DriverDeliveries />
        </RoleRoute>
      } />
      <Route path="/driver/profile" element={
        <RoleRoute allowedRoles={['driver']}>
          <DriverProfile />
        </RoleRoute>
      } />

      {/* Admin routes */}
      <Route path="/admin" element={
        <RoleRoute allowedRoles={['admin']}>
          <Navigate to="/admin/dashboard" replace />
        </RoleRoute>
      } />
      <Route path="/admin/dashboard" element={
        <RoleRoute allowedRoles={['admin']}>
          <AdminDashboard />
        </RoleRoute>
      } />
      <Route path="/admin/orders" element={
        <RoleRoute allowedRoles={['admin']}>
          <AdminOrders />
        </RoleRoute>
      } />
      <Route path="/admin/invoices" element={
        <RoleRoute allowedRoles={['admin']}>
          <InvoicePage />
        </RoleRoute>
      } />
      <Route path="/admin/reports" element={
        <RoleRoute allowedRoles={['admin']}>
          <ReportsPage />
        </RoleRoute>
      } />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

// ─── App root ─────────────────────────────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div
          className="min-h-screen"
          style={{ background: '#04111f', color: 'white' }}
        >
          <DriverLocationTracker />
          <AppRoutes />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App