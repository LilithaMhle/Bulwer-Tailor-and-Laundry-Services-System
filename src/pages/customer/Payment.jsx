import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'

export default function Payment() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [paymentSuccess, setPaymentSuccess] = useState(false)
  const [successOrderId, setSuccessOrderId] = useState(null)
  const [successInvoice, setSuccessInvoice] = useState(null)

  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [cardName, setCardName] = useState('')

  const orderData = location.state

  // ─── Card number formatting ───────────────────────────────────────────────
  const handleCardNumberChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 16)
    const formatted = digits.match(/.{1,4}/g)?.join(' ') || digits
    setCardNumber(formatted)
    setFieldErrors((prev) => ({ ...prev, cardNumber: null }))
  }

  // ─── Expiry formatting ────────────────────────────────────────────────────
  const handleExpiryChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4)
    const formatted = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits
    setExpiry(formatted)
    setFieldErrors((prev) => ({ ...prev, expiry: null }))
  }

  // ─── CVV ──────────────────────────────────────────────────────────────────
  const handleCvvChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4)
    setCvv(digits)
    setFieldErrors((prev) => ({ ...prev, cvv: null }))
  }

  // ─── Validation ───────────────────────────────────────────────────────────
  const validate = () => {
    const errors = {}
    const rawDigits = cardNumber.replace(/\s/g, '')

    if (rawDigits.length !== 16) {
      errors.cardNumber = 'Card number must be 16 digits'
    }

    if (!expiry.includes('/') || expiry.length !== 5) {
      errors.expiry = 'Invalid expiry date'
    } else {
      const [mm, yy] = expiry.split('/')
      const month = parseInt(mm, 10)
      const year = parseInt(yy, 10)
      const now = new Date()
      const currentYear = now.getFullYear() % 100
      const currentMonth = now.getMonth() + 1
      if (
        month < 1 || month > 12 ||
        year < currentYear ||
        (year === currentYear && month < currentMonth)
      ) {
        errors.expiry = 'Card has expired or invalid date'
      }
    }

    if (cvv.length < 3) {
      errors.cvv = 'CVV must be 3 or 4 digits'
    }

    if (!cardName.trim()) {
      errors.cardName = 'Please enter the name on your card'
    }

    return errors
  }

  // ─── All fields filled check (for button colour only) ────────────────────
  const allFilled =
    cardNumber.replace(/\s/g, '').length === 16 &&
    expiry.length === 5 &&
    cvv.length >= 3 &&
    cardName.trim().length > 0

  // ─── Payment handler ──────────────────────────────────────────────────────
  const handlePayment = async () => {
    setError(null)
    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    if (!user?.id) {
      setError('You must be signed in to pay.')
      return
    }

    if (!orderData) {
      setError('No order data found. Please go back and try again.')
      return
    }

    setLoading(true)

    try {
      // Simulate processing delay
      await new Promise((resolve) => setTimeout(resolve, 2000))

      const { data: customerProfile } = await supabase.from('profiles').select('full_name, phone').eq('id', user.id).single()
      const customerName = customerProfile?.full_name || user.email?.split('@')[0] || 'Customer'

      // Build the order payload — include customer name/phone where available
      const orderPayload = {
        customer_id: user.id,
        customer_full_name: customerName,
        customer_phone: customerProfile?.phone || null,
        service_type: orderData.service || orderData.service_type || null,
        clothing_type: orderData.clothingType || orderData.clothing_type || null,
        clothing_description: orderData.clothingDescription || orderData.clothing_description || null,
        special_instructions: orderData.specialInstructions || orderData.special_instructions || null,
        collection_option: orderData.collectionOption || orderData.collection_option || null,
        delivery_address: orderData.address || orderData.delivery_address || null,
        delivery_zone: orderData.zone || orderData.delivery_zone || null,
        pickup_fee: orderData.pickupFee ?? orderData.pickup_fee ?? 0,
        delivery_fee: orderData.deliveryFee ?? orderData.delivery_fee ?? 0,
        service_price: orderData.servicePrice ?? orderData.service_price ?? 0,
        total_amount: orderData.total ?? orderData.total_amount ?? 0,
        status: 'paid',
        payment_status: 'paid',
        expected_date: orderData.expectedDate || orderData.expected_date || null,
        urgency: orderData.urgency || null,
      }

      const { data: newOrder, error: orderError } = await supabase
        .from('orders')
        .insert(orderPayload)
        .select()
        .single()

      if (orderError) throw new Error('Order save failed: ' + orderError.message)

      // Save tailoring measurements if applicable
      if (
        (orderData.service === 'tailoring' || orderData.service_type === 'tailoring') &&
        orderData.measurements
      ) {
        const { error: measError } = await supabase.from('tailoring_measurements').insert({
          order_id: newOrder.id,
          height_cm: orderData.measurements.height || null,
          chest_cm: orderData.measurements.chest || null,
          waist_cm: orderData.measurements.waist || null,
          hips_cm: orderData.measurements.hips || null,
          shoulder_width_cm: orderData.measurements.shoulder || null,
          sleeve_length_cm: orderData.measurements.sleeve || null,
          inseam_length_cm: orderData.measurements.inseam || null,
          notes: orderData.measurements.notes || null,
        })
        if (measError) console.warn('Measurements save failed:', measError.message)
      }

      // Generate invoice
      const invoiceNumber = `BLS-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`

      // Save order items if provided (requires migration creating order_items)
      if (orderData.items && Array.isArray(orderData.items) && orderData.items.length > 0) {
        try {
          const itemsPayload = orderData.items.map((it) => ({
            order_id: newOrder.id,
            service_type: it.service || orderData.service || orderData.service_type || null,
            clothing_type: it.clothingType || it.clothing_type || null,
            description: it.note || it.description || null,
            quantity: it.quantity || 1,
            unit_price: it.unitPrice || it.unit_price || 0,
          }))
          const { error: itemsError } = await supabase.from('order_items').insert(itemsPayload)
          if (itemsError) console.warn('Order items save failed:', itemsError.message)
        } catch (e) {
          console.warn('Order items save unexpected error:', e.message)
        }
      }

      const { error: invoiceError } = await supabase.from('invoices').insert({
        order_id: newOrder.id,
        invoice_number: invoiceNumber,
        customer_full_name: customerName,
        customer_phone: customerProfile?.phone || null,
        subtotal: orderData.servicePrice ?? orderData.service_price ?? 0,
        fees: (orderData.pickupFee ?? 0) + (orderData.deliveryFee ?? 0),
        total: orderData.total ?? orderData.total_amount ?? 0,
        issued_at: new Date().toISOString(),
        paid_at: new Date().toISOString(),
      })

      if (invoiceError) console.warn('Invoice save failed:', invoiceError.message)

      setSuccessOrderId(newOrder.id)
      setSuccessInvoice(invoiceNumber)
      setPaymentSuccess(true)
      setLoading(false)

      setTimeout(() => {
        navigate(`/customer/track/${newOrder.id}`)
      }, 4000)
    } catch (err) {
      console.error('Payment error:', err)
      setError(err.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  // ─── Success screen ───────────────────────────────────────────────────────
  if (paymentSuccess) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6 relative overflow-hidden"
        style={{ background: '#04111f' }}
      >
        <div className="absolute top-16 right-[-60px] w-[200px] h-[200px] rounded-full" style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
        <div className="absolute bottom-[-40px] left-[-40px] w-[140px] h-[140px] rounded-full" style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
        <div className="absolute top-[40%] left-[10px] w-[70px] h-[70px] rounded-full" style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />

        <div className="text-center w-full max-w-sm relative z-10">
          {/* Green checkmark circle */}
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background: 'rgba(30,100,40,0.3)', border: '2px solid rgba(56,160,60,0.6)' }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#97c459" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>

          <h1 className="text-white font-extrabold text-xl mb-2">Payment Successful!</h1>
          <p className="text-[13px] mb-1" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Invoice: <span style={{ color: '#4a90d9', fontWeight: 700 }}>{successInvoice}</span>
          </p>
          <p className="text-[13px] mb-6" style={{ color: 'rgba(255,255,255,0.5)' }}>
            Status: <span style={{ color: '#85b7eb' }}>Awaiting driver assignment</span>
          </p>
          <p className="text-[11px] mb-6" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Redirecting to tracking in a moment...
          </p>

          <button
            onClick={() => navigate(`/customer/track/${successOrderId}`)}
            className="w-full py-3 rounded-lg text-white font-extrabold text-[13px]"
            style={{ background: '#1a5fbf' }}
          >
            Track My Order
          </button>
        </div>
      </div>
    )
  }

  // ─── Payment form ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen relative overflow-hidden pb-24" style={{ background: '#04111f' }}>
      {/* Bubbles */}
      <div className="absolute top-16 right-[-60px] w-[200px] h-[200px] rounded-full" style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
      <div className="absolute bottom-[-40px] left-[-40px] w-[140px] h-[140px] rounded-full" style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
      <div className="absolute top-[40%] right-[10px] w-[80px] h-[80px] rounded-full" style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />

      <div className="max-w-md mx-auto px-4 py-6 relative z-10">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(-1)}
            className="w-8 h-8 flex items-center justify-center rounded-lg"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <div>
            <h1 className="text-white font-extrabold text-[15px]">Secure Payment</h1>
            <p className="text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>Complete your order</p>
          </div>
        </div>

        {/* Order summary */}
        {orderData && (
          <div className="rounded-2xl p-4 mb-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>Order summary</p>
            <div className="space-y-2">
              {orderData.service && (
                <div className="flex justify-between">
                  <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Service</span>
                  <span className="text-white text-[13px] font-semibold capitalize">{orderData.service}</span>
                </div>
              )}
              {orderData.pickupFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Pickup fee</span>
                  <span className="text-white text-[13px]">R{orderData.pickupFee}</span>
                </div>
              )}
              {orderData.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Delivery fee</span>
                  <span className="text-white text-[13px]">R{orderData.deliveryFee}</span>
                </div>
              )}
              <div className="flex justify-between pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <span className="text-white font-bold text-[13px]">Total</span>
                <span className="font-extrabold text-[15px]" style={{ color: '#4a90d9' }}>R{orderData.total ?? orderData.total_amount ?? 0}</span>
              </div>
            </div>
          </div>
        )}

        {/* Card details */}
        <div className="rounded-2xl p-4 mb-5" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
          <p className="text-[9px] uppercase tracking-[1.8px] mb-4" style={{ color: 'rgba(255,255,255,0.28)' }}>Card details</p>

          {/* Card brand badges */}
          <div className="flex gap-2 mb-4">
            {['VISA', 'MC', 'AMEX'].map((brand) => (
              <div key={brand} className="px-3 py-1 rounded-md" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)' }}>
                <span className="text-[11px] font-bold" style={{ color: 'rgba(255,255,255,0.6)' }}>{brand}</span>
              </div>
            ))}
          </div>

          {/* Card number */}
          <div className="mb-3">
            <span className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>Card number</span>
            <input
              type="text"
              inputMode="numeric"
              placeholder="1234 5678 9012 3456"
              value={cardNumber}
              maxLength={19}
              onChange={handleCardNumberChange}
              className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: fieldErrors.cardNumber ? '1px solid rgba(226,75,74,0.6)' : '1px solid rgba(255,255,255,0.12)',
              }}
            />
            {fieldErrors.cardNumber && <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.cardNumber}</p>}
          </div>

          {/* Expiry + CVV */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <span className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>Expiry</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="MM/YY"
                value={expiry}
                maxLength={5}
                onChange={handleExpiryChange}
                className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: fieldErrors.expiry ? '1px solid rgba(226,75,74,0.6)' : '1px solid rgba(255,255,255,0.12)',
                }}
              />
              {fieldErrors.expiry && <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.expiry}</p>}
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>CVV</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="123"
                value={cvv}
                maxLength={4}
                onChange={handleCvvChange}
                className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  border: fieldErrors.cvv ? '1px solid rgba(226,75,74,0.6)' : '1px solid rgba(255,255,255,0.12)',
                }}
              />
              {fieldErrors.cvv && <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.cvv}</p>}
            </div>
          </div>

          {/* Cardholder name */}
          <div>
            <span className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>Cardholder name</span>
            <input
              type="text"
              placeholder="Full name on card"
              value={cardName}
              onChange={(e) => { setCardName(e.target.value); setFieldErrors((p) => ({ ...p, cardName: null })) }}
              className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: fieldErrors.cardName ? '1px solid rgba(226,75,74,0.6)' : '1px solid rgba(255,255,255,0.12)',
              }}
            />
            {fieldErrors.cardName && <p className="text-[11px] mt-1" style={{ color: '#F09595' }}>{fieldErrors.cardName}</p>}
          </div>
        </div>

        {/* SSL notice */}
        <div className="flex items-center justify-center gap-2 mb-5">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3882dc" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
          <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.35)' }}>256-bit SSL encrypted. Your data is safe.</span>
        </div>

        {/* General error */}
        {error && (
          <div className="rounded-lg p-3 mb-4 text-[12px]" style={{ background: 'rgba(226,75,74,0.12)', border: '1px solid rgba(226,75,74,0.3)', color: '#F09595' }}>
            {error}
          </div>
        )}

        {/* Pay button — only disabled while loading, NOT based on validation */}
        <button
          type="button"
          onClick={handlePayment}
          disabled={loading}
          className="w-full py-3 rounded-lg text-white font-extrabold text-[13px] transition-all duration-200"
          style={{
            background: loading ? 'rgba(255,255,255,0.1)' : allFilled ? '#1a5fbf' : 'rgba(56,130,220,0.35)',
            color: loading ? 'rgba(255,255,255,0.4)' : 'white',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
              </svg>
              Processing payment...
            </span>
          ) : (
            `Pay R${orderData?.total ?? orderData?.total_amount ?? 0} Securely`
          )}
        </button>

      </div>
    </div>
  )
}