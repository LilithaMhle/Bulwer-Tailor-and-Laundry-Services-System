import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav from '../../components/BottomNav'
import BulwerChatbot from '../../components/BulwerChatbot'

// Maps numeric option id to the exact string the database expects
const COLLECTION_OPTION_MAP = {
  1: 'pickup_deliver',
  2: 'bring_deliver',
  3: 'pickup_collect',
  4: 'bring_collect',
}

export default function PlaceOrder() {
  const navigate = useNavigate()

  const [selectedService, setSelectedService] = useState('washing')
  const [clothingType, setClothingType] = useState('')
  const [customDescription, setCustomDescription] = useState('')
  const [specialInstructions, setSpecialInstructions] = useState('')
  const [selectedOption, setSelectedOption] = useState(1)
  const [address, setAddress] = useState('')
  const [zone, setZone] = useState(null)
  const [zoneMessage, setZoneMessage] = useState('')
  const [distanceKm, setDistanceKm] = useState(10)

  const services = [
    { id: 'washing',     name: 'Washing',    price: 80,  icon: '👕' },
    { id: 'ironing',     name: 'Ironing',    price: 100, icon: '🔥' },
    { id: 'alterations', name: 'Alterations',price: 200, icon: '📏' },
    { id: 'tailoring',   name: 'Tailoring',  price: 2500, icon: '✂️' },
    { id: 'repairs',     name: 'Repairs',    price: 150, icon: '🧵' },
    { id: 'dry_clean',   name: 'Dry Clean',  price: 300, icon: '🧼' },
  ]

  const clothingTypes = [
    'Select clothing type',
    'Shirt',
    'Trouser/Pants',
    'Dress',
    'Jacket/Coat',
    'Skirt',
    'Suit',
    'School Uniform',
    'Traditional attire',
    'Other',
  ]

  // pricing matrix: service -> clothing type -> unit price (override service base)
  const pricingMatrix = {
    washing: { Shirt: 80, 'Trouser/Pants': 100, Dress: 200, 'Jacket/Coat': 220, Skirt: 150, Suit: 400, 'School Uniform': 120, 'Traditional attire': 300, Other: 150 },
    ironing: { Shirt: 40, 'Trouser/Pants': 50, Dress: 100, 'Jacket/Coat': 120, Skirt: 80, Suit: 180, 'School Uniform': 60, 'Traditional attire': 140, Other: 80 },
    alterations: { Shirt: 120, 'Trouser/Pants': 150, Dress: 300, 'Jacket/Coat': 350, Skirt: 200, Suit: 600, 'School Uniform': 180, 'Traditional attire': 400, Other: 200 },
    tailoring: { Shirt: 800, 'Trouser/Pants': 900, Dress: 2500, 'Jacket/Coat': 2200, Skirt: 1800, Suit: 3000, 'School Uniform': 1500, 'Traditional attire': 2800, Other: 1500 },
    repairs: { Shirt: 60, 'Trouser/Pants': 80, Dress: 150, 'Jacket/Coat': 160, Skirt: 120, Suit: 250, 'School Uniform': 100, 'Traditional attire': 200, Other: 100 },
    dry_clean: { Shirt: 120, 'Trouser/Pants': 140, Dress: 400, 'Jacket/Coat': 360, Skirt: 220, Suit: 600, 'School Uniform': 200, 'Traditional attire': 500, Other: 220 },
  }

  const [items, setItems] = useState([])
  const [itemType, setItemType] = useState('')
  const [itemQuantity, setItemQuantity] = useState(1)
  const [itemNote, setItemNote] = useState('')

  const addItem = () => {
    if (!itemType) return
    const unit = (pricingMatrix[selectedService] && pricingMatrix[selectedService][itemType]) || (services.find(s=>s.id===selectedService)?.price || 0)
    setItems((prev)=>[...prev,{ id: Date.now(), service: selectedService, clothingType: itemType, quantity: Number(itemQuantity||1), unitPrice: unit, note: itemNote }])
    setItemType('')
    setItemQuantity(1)
    setItemNote('')
  }

  const removeItem = (id) => setItems((prev)=>prev.filter(i=>i.id!==id))

  const collectionOptions = [
    { id: 1, icon: '🚗', text: 'Pickup from me, deliver back' },
    { id: 2, icon: '🏪', text: 'I bring to store, deliver back' },
    { id: 3, icon: '📦', text: 'Pickup from me, I collect from store' },
    { id: 4, icon: '🚶', text: 'I bring and collect from store' },
  ]

  // Streets and areas considered nearby (Berea and surrounds)
  const nearbyAreas = [
    'bulwer', 'berea', 'glenwood', 'musgrave', 'overport', 'umbilo',
    'tollgate', 'congella', 'mayville', 'ridge', 'davenport', 'hunt road',
    'helen joseph', 'mathews meyiwa', 'essenwood', 'manning', 'brickfield',
    'francois', 'gordon', 'cowey', 'aberdeen', 'innes', 'burnwood',
    'windermere', 'brand', 'randles', 'currie', 'gillespie', 'florida',
    'nicol', 'trenchard', 'marriott', 'centenary', 'st thomas', 'mitchell',
    'napier', 'sutton', 'alan paton', 'sparks', 'peter mokaba', 'ridge road',
    'spine road', 'sarnia', 'clare', 'jan smuts', 'morningside', 'greyville',
    'stamford hill', 'sydenham', 'mount vernon', 'umbilo road', 'masabalala',
    'yusuf dadoo', 'dr pixley', 'edwin swales', 'kenneth kaunda',
    'ordnance road', 'stalwart simelane', 'walter gilbert', 'cathedral road',
    'pine street', 'smith street', 'west street', 'field street',
    'victoria embankment', 'margaret mncadi', 'monty naicker', 'dr ab xuma',
    'alice street', 'bertha mkhize', 'soldiers way', 'bram fischer',
    'dr yusuf dadoo', 'commercial road', 'point road', 'marine parade',
    'snell parade', 'north beach', 'south beach', 'bay of plenty',
    'addington', 'south end', 'harbour', 'warwick', 'brookside',
    'ashley', 'bellair', 'malvern', 'clairwood', 'jacobs', 'mobeni',
    'rossburgh', 'woodhurst', 'woodlands', 'yellowwood park',
    'escombe', 'athlone', 'clinton', 'manor gardens',
    'durban central', 'cbd', 'point', 'beachfront',
  ]

  const detectZone = (inputAddress) => {
    const lower = (inputAddress || '').toLowerCase()
    const isNearby = nearbyAreas.some((area) => lower.includes(area))
    if (isNearby) {
      setZone('nearby')
      setZoneMessage('📍 Nearby area detected — default distance set to 10 km')
      setDistanceKm(10)
    } else if (lower.trim().length >= 5) {
      setZone('further')
      setZoneMessage('📍 Further area detected — default distance set to 20 km')
      setDistanceKm(20)
    }
  }

  const needsAddress = selectedOption === 1 || selectedOption === 3

  const calculateDistanceRate = (distance) => {
    if (!distance || distance <= 0) return 0
    if (distance <= 10) return 15
    if (distance <= 20) return 20
    if (distance <= 30) return 30
    return 40
  }

  const getFee = (type) => {
    const rate = calculateDistanceRate(distanceKm)
    if (type === 'pickup') return needsAddress ? rate : 0
    if (type === 'delivery') return (selectedOption === 1 || selectedOption === 2) ? rate : 0
    return 0
  }

  const calculateTotal = () => {
    const itemsTotal = items.reduce((sum,i)=>sum + (Number(i.unitPrice||0) * Number(i.quantity||1)),0)
    // if no items, fallback to single service price
    const base = items.length ? itemsTotal : (services.find((s) => s.id === selectedService)?.price || 0)
    return base + getFee('pickup') + getFee('delivery')
  }

  const hasOrderItems = items.length > 0 || clothingType || customDescription
  const isFormValid = () => {
    if (!hasOrderItems) return false
    if (needsAddress) {
      return address.trim().length >= 5 && zone !== null && Number(distanceKm) > 0
    }
    return true
  }

  const handleContinue = () => {
    const servicePrice = services.find((s) => s.id === selectedService)?.price || 0

    // ✅ THIS IS THE KEY FIX — always send the string value, never the number
    const collectionOptionString = COLLECTION_OPTION_MAP[selectedOption]

      const calculatedItems = items.length > 0
      ? items
      : [{
          service: selectedService,
          clothingType: clothingType || null,
          quantity: 1,
          unitPrice: pricingMatrix[selectedService]?.[clothingType] || servicePrice,
          note: customDescription || null,
        }]

    const orderData = {
        service: selectedService,
        service_type: selectedService,           // include both keys for safety
        servicePrice,
        service_price: servicePrice,
        clothingType: clothingType || null,
        clothing_type: clothingType || null,
        clothingDescription: customDescription || null,
        clothing_description: customDescription || null,
        specialInstructions: specialInstructions || null,
        special_instructions: specialInstructions || null,
        collectionOption: collectionOptionString, // ✅ string not number
        collection_option: collectionOptionString,
        address: needsAddress ? address : null,
        delivery_address: needsAddress ? address : null,
        zone: zone || null,
        delivery_zone: zone || null,
        distance_km: Number(distanceKm) || null,
        pickupFee: getFee('pickup'),
        pickup_fee: getFee('pickup'),
        deliveryFee: getFee('delivery'),
        delivery_fee: getFee('delivery'),
        items: calculatedItems,
        total: calculateTotal(),
        total_amount: calculateTotal(),
      }

    if (selectedService === 'tailoring') {
      navigate('/customer/tailoring-measurements', { state: orderData })
    } else {
      navigate('/customer/payment', { state: orderData })
    }
  }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-24">
      {/* Bubbles */}
      <div className="absolute top-20 right-[-60px] w-[200px] h-[200px] rounded-full"
        style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
      <div className="absolute bottom-[-40px] left-[-40px] w-[140px] h-[140px] rounded-full"
        style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />
      <div className="absolute top-[40%] left-[10px] w-[80px] h-[80px] rounded-full"
        style={{ background: 'rgba(24,95,165,0.07)', border: '1px solid rgba(24,95,165,0.13)' }} />

      <div className="max-w-md mx-auto px-4 py-6 relative z-10">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/customer')}
            className="w-8 h-8 flex items-center justify-center rounded-lg"
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-white text-[15px] font-extrabold">New Order</h1>
        </div>

        {/* Section 1 — Services */}
        <div className="mb-6">
          <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>
            Choose a service
          </p>
          <div className="grid grid-cols-3 gap-2">
            {services.map((service) => {
              const active = selectedService === service.id
              return (
                <button
                  key={service.id}
                  onClick={() => setSelectedService(service.id)}
                  className="p-3 rounded-xl text-center transition-all"
                  style={{
                    background: active ? 'rgba(56,130,220,0.14)' : 'rgba(255,255,255,0.04)',
                    border: active ? '1px solid rgba(56,130,220,0.4)' : '1px solid rgba(255,255,255,0.09)',
                  }}
                >
                  <div className="text-2xl mb-1">{service.icon}</div>
                  <div className="text-[11px] font-semibold mb-0.5" style={{ color: active ? '#fff' : 'rgba(255,255,255,0.65)' }}>
                    {service.name}
                  </div>
                  <div className="text-[10px]" style={{ color: '#4a90d9' }}>from R{service.price}</div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Section 2 — Clothing (non-tailoring only) */}
        {selectedService !== 'tailoring' && (
          <div className="rounded-2xl p-4 mb-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
            <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>
              Clothing items
            </p>

            <label className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
              Type of clothing
            </label>
            <select
              value={clothingType}
              onChange={(e) => setClothingType(e.target.value)}
              className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none mb-3"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
            >
              {clothingTypes.map((type, i) => (
                <option key={i} value={type === 'Select clothing type' ? '' : type} style={{ background: '#04111f' }}>
                  {type}
                </option>
              ))}
            </select>

            <label className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
              Or describe your item
            </label>
            <input
              type="text"
              value={customDescription}
              onChange={(e) => setCustomDescription(e.target.value)}
              placeholder="e.g. wedding dress, school jersey..."
              className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none mb-3"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
            />

            <label className="block text-[9px] uppercase tracking-[1px] mb-1" style={{ color: 'rgba(255,255,255,0.38)' }}>
              Special instructions
            </label>
            <textarea
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="Stains, delicate fabric, care preferences..."
              rows={3}
              className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none resize-none"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
            />

            <div className="mt-4 rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4">
              <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>
                Add order item
              </p>
              <div className="grid gap-3 sm:grid-cols-2 mb-3">
                <label className="block">
                  <span className="text-[9px] uppercase tracking-[1px] text-[rgba(255,255,255,0.38)]">Clothing type</span>
                  <select
                    value={itemType}
                    onChange={(e) => setItemType(e.target.value)}
                    className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
                  >
                    <option value="">Select clothing type</option>
                    {clothingTypes.slice(1).map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-[9px] uppercase tracking-[1px] text-[rgba(255,255,255,0.38)]">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    value={itemQuantity}
                    onChange={(e) => setItemQuantity(Math.max(1, Number(e.target.value || 1)))}
                    className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
                    style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
                  />
                </label>
              </div>
              <label className="block mb-3">
                <span className="text-[9px] uppercase tracking-[1px] text-[rgba(255,255,255,0.38)]">Notes</span>
                <input
                  type="text"
                  value={itemNote}
                  onChange={(e) => setItemNote(e.target.value)}
                  placeholder="e.g. two shirts, extra delicate..."
                  className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
                />
              </label>
              <button
                type="button"
                onClick={addItem}
                className="w-full rounded-lg py-3 text-[13px] font-bold text-white bg-[#1a5fbf]"
              >
                Add Item
              </button>
            </div>

            {items.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-4">
                <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>
                  Order items
                </p>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl bg-[rgba(255,255,255,0.05)] p-3">
                      <div>
                        <div className="text-white text-sm font-bold">{item.clothingType || 'Item'}</div>
                        <div className="text-[rgba(255,255,255,0.6)] text-xs">Qty: {item.quantity}, R{item.unitPrice} each</div>
                        {item.note && <div className="text-[rgba(255,255,255,0.55)] text-[11px]">{item.note}</div>}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-[#f87171] text-xs font-bold"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Section 3 — Collection options */}
        <div className="mb-6">
          <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>
            How would you like this handled?
          </p>
          <div className="grid grid-cols-2 gap-3">
            {collectionOptions.map((option) => {
              const active = selectedOption === option.id
              return (
                <button
                  key={option.id}
                  onClick={() => { setSelectedOption(option.id); setZone(null); setZoneMessage('') }}
                  className="p-3 rounded-xl text-center transition-all"
                  style={{
                    background: active ? 'rgba(56,130,220,0.14)' : 'rgba(255,255,255,0.03)',
                    border: active ? '1px solid rgba(56,130,220,0.4)' : '1px solid rgba(255,255,255,0.1)',
                  }}
                >
                  <div className="text-2xl mb-2">{option.icon}</div>
                  <div className="text-[11px] leading-tight" style={{ color: active ? '#fff' : 'rgba(255,255,255,0.7)' }}>
                    {option.text}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Address input — only when pickup needed */}
        {needsAddress && (
          <div className="mb-6">
            <label className="block text-[9px] uppercase tracking-[1px] mb-2" style={{ color: 'rgba(255,255,255,0.38)' }}>
              Your pickup / delivery address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value)
                if (e.target.value.length >= 5) detectZone(e.target.value)
              }}
              onBlur={() => address.trim() && detectZone(address)}
              placeholder="e.g. 12 Gordon Road, Bulwer"
              className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
            />

            {/* Zone detection result */}
            {zoneMessage && (
              <div
                className="mt-2 rounded-lg px-3 py-2 text-[12px] font-medium"
                style={
                  zone === 'nearby'
                    ? { background: 'rgba(30,100,40,0.2)', border: '1px solid rgba(56,160,60,0.35)', color: '#97c459' }
                    : { background: 'rgba(186,117,23,0.15)', border: '1px solid rgba(186,117,23,0.35)', color: '#FAC775' }
                }
              >
                {zoneMessage}
              </div>
            )}

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[9px] uppercase tracking-[1px] text-[rgba(255,255,255,0.38)]">Distance (km)</span>
                <input
                  type="number"
                  min="1"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(Math.max(1, Number(e.target.value || 1)))}
                  className="w-full rounded-lg px-3 py-[9px] text-white text-[13px] outline-none"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)' }}
                />
              </label>
              <div className="block">
                <span className="text-[9px] uppercase tracking-[1px] text-[rgba(255,255,255,0.38)]">Estimated fee</span>
                <div className="w-full rounded-lg px-3 py-[9px] text-white text-[13px]" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  R{calculateDistanceRate(distanceKm)} per pickup/delivery leg
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Section 4 — Order summary */}
        <div className="rounded-2xl p-4 mb-6" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
          <p className="text-[9px] uppercase tracking-[1.8px] mb-3" style={{ color: 'rgba(255,255,255,0.28)' }}>
            Order summary
          </p>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Service</span>
              <span className="text-white text-[13px] capitalize">{services.find((s) => s.id === selectedService)?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Service price</span>
              <span className="text-white text-[13px]">R{services.find((s) => s.id === selectedService)?.price}</span>
            </div>
            {getFee('pickup') > 0 && (
              <div className="flex justify-between">
                <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Pickup fee</span>
                <span className="text-white text-[13px]">R{getFee('pickup')}</span>
              </div>
            )}
            {getFee('delivery') > 0 && (
              <div className="flex justify-between">
                <span className="text-[13px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Delivery fee</span>
                <span className="text-white text-[13px]">R{getFee('delivery')}</span>
              </div>
            )}
            <div
              className="flex justify-between pt-2"
              style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
            >
              <span className="text-white font-bold text-[13px]">Total</span>
              <span className="font-extrabold text-[15px]" style={{ color: '#4a90d9' }}>R{calculateTotal()}</span>
            </div>
          </div>
        </div>

        {/* Continue button */}
        <button
          onClick={handleContinue}
          disabled={!isFormValid()}
          className="w-full py-3 rounded-lg font-extrabold text-[13px] text-white transition-all"
          style={{
            background: isFormValid() ? '#1a5fbf' : 'rgba(255,255,255,0.08)',
            color: isFormValid() ? '#fff' : 'rgba(255,255,255,0.3)',
            cursor: isFormValid() ? 'pointer' : 'not-allowed',
          }}
        >
          {selectedService === 'tailoring' ? 'Continue to Measurements' : 'Continue to Payment'}
        </button>

      </div>

      <BulwerChatbot />
      <BottomNav />
    </div>
  )
}