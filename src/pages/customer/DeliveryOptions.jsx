import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import BottomNav from '../../components/BottomNav'
import BulwerChatbot from '../../components/BulwerChatbot'

export default function DeliveryOptions() {
  const navigate = useNavigate()
  const location = useLocation()
  const orderData = location.state

  const [selectedOption, setSelectedOption] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [specialInstructions, setSpecialInstructions] = useState('')

  const deliveryOptions = [
    {
      id: 'pickup_delivery',
      title: 'Pickup & Deliver',
      description: 'Driver collects from your address and delivers back',
      fee: 50,
      icon: '🚗',
      available: true
    },
    {
      id: 'dropoff_delivery',
      title: 'Drop-off & Deliver',
      description: 'You drop off at store, we deliver back to you',
      fee: 30,
      icon: '🏪',
      available: true
    },
    {
      id: 'pickup_collect',
      title: 'Pickup & Collect',
      description: 'Driver collects and you collect from store',
      fee: 25,
      icon: '🏠',
      available: true
    },
    {
      id: 'dropoff_collect',
      title: 'Drop-off & Collect',
      description: 'You drop off and collect from store',
      fee: 0,
      icon: '🚶',
      available: true
    }
  ]

  const handleContinue = () => {
    const updatedOrderData = {
      ...orderData,
      deliveryOption: selectedOption,
      deliveryAddress,
      specialInstructions
    }
    navigate('/customer/payment', { state: updatedOrderData })
  }

  const isFormValid = () => {
    if (!selectedOption) return false
    if (selectedOption === 'pickup_delivery' || selectedOption === 'dropoff_delivery') {
      return deliveryAddress.trim().length > 0
    }
    return true
  }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-20">
      {/* Floating bubble decorations */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="max-w-md mx-auto px-4 py-6 pb-20">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/customer/tailoring-measurements')} className="mr-4">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-white text-base font-extrabold">Delivery Options</h1>
          <div className="bg-[rgba(56,130,220,0.15)] border border-[rgba(56,130,220,0.3)] rounded-md px-2 py-1">
            <span className="text-[#85b7eb] text-[10px] font-bold">Tailoring</span>
          </div>
        </div>

        {/* Info banner */}
        <div className="bg-[rgba(24,95,165,0.12)] border border-[rgba(56,130,220,0.22)] rounded-[10px] p-2.5 mb-8">
          <div className="flex items-start">
            <div className="w-4 h-4 bg-[#3882dc] rounded-sm flex items-center justify-center mr-2 mt-0.5">
              <span className="text-white text-xs">!</span>
            </div>
            <p className="text-[#85b7eb] text-[11px] leading-tight">
              Choose how you want your tailored clothes delivered. Delivery fees apply for convenience.
            </p>
          </div>
        </div>

        {/* Delivery options */}
        <div className="space-y-3 mb-8">
          {deliveryOptions.map((option) => (
            <div
              key={option.id}
              onClick={() => {
                console.log('Selected option:', option.id)
                setSelectedOption(option.id)
              }}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                selectedOption === option.id
                  ? 'bg-[rgba(56,130,220,0.15)] border-[rgba(56,130,220,0.4)]'
                  : 'bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.09)]'
              }`}
            >
              <div className="flex items-start">
                <div className="text-2xl mr-3 mt-0.5">{option.icon}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-white font-bold text-sm">{option.title}</h3>
                    <div className="flex items-center">
                      {option.fee > 0 && (
                        <span className="text-[#4a90d9] font-extrabold text-sm mr-2">R{option.fee}</span>
                      )}
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        selectedOption === option.id
                          ? 'border-[#3882dc] bg-[#3882dc]'
                          : 'border-[rgba(255,255,255,0.3)]'
                      }`}>
                        {selectedOption === option.id && (
                          <div className="w-full h-full rounded-full bg-white scale-50"></div>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="text-[rgba(255,255,255,0.6)] text-xs leading-tight">{option.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Delivery address (conditional) */}
        {(selectedOption === 'pickup_delivery' || selectedOption === 'dropoff_delivery') && (
          <div className="mb-6">
            <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3">Delivery address</h2>
            <textarea
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Enter your full delivery address..."
              rows={3}
              className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white placeholder-[rgba(255,255,255,0.22)] outline-none focus:border-[rgba(56,130,220,0.55)] resize-none"
            />
          </div>
        )}

        {/* Special instructions */}
        <div className="mb-8">
          <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3">Special instructions</h2>
          <textarea
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            placeholder="Any special delivery instructions? (e.g., leave at security, ring doorbell, etc.)"
            rows={2}
            className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white placeholder-[rgba(255,255,255,0.22)] outline-none focus:border-[rgba(56,130,220,0.55)] resize-none"
          />
        </div>

        {/* Order summary */}
        <div className="bg-[rgba(56,130,220,0.07)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4 mb-8">
          <div className="text-sm mb-2">
            <span className="text-[rgba(255,255,255,0.7)]">Service:</span>
            <span className="text-white ml-2">Custom tailoring</span>
          </div>
          <div className="text-sm mb-2">
            <span className="text-[rgba(255,255,255,0.7)]">Delivery:</span>
            <span className="text-white ml-2">
              {selectedOption && deliveryOptions.find(opt => opt.id === selectedOption)?.title}
            </span>
          </div>
          <div className="text-sm mb-3">
            <span className="text-[rgba(255,255,255,0.7)]">Delivery fee:</span>
            <span className="text-white ml-2">
              {selectedOption ? `R${deliveryOptions.find(opt => opt.id === selectedOption)?.fee || 0}` : 'Select option'}
            </span>
          </div>
          <div className="text-[#4a90d9] font-extrabold text-sm">
            Total: R{350 + (selectedOption ? deliveryOptions.find(opt => opt.id === selectedOption)?.fee || 0 : 0)}
          </div>
        </div>

        {/* Continue button */}
        <button
          onClick={handleContinue}
          disabled={!isFormValid()}
          className={`w-full py-3 rounded-md font-extrabold text-sm mb-6 ${
            isFormValid()
              ? 'bg-[#1a5fbf] text-white'
              : 'bg-[rgba(255,255,255,0.1)] text-[rgba(255,255,255,0.3)]'
          }`}
        >
          Continue to Payment
        </button>
      </div>
      <BulwerChatbot />
      <BottomNav />
    </div>
  )
}
