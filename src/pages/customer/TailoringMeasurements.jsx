import { useState, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import BottomNav from '../../components/BottomNav'

export default function TailoringMeasurements() {
  const navigate = useNavigate()
  const location = useLocation()
  const fileInputRef = useRef(null)

  const [measurements, setMeasurements] = useState({
    height: '',
    chest: '',
    waist: '',
    hips: '',
    shoulder: '',
    sleeve: '',
    inseam: '',
    notes: ''
  })

  const [inspoImages, setInspoImages] = useState([])
  const [completionDate, setCompletionDate] = useState('')
  const [urgency, setUrgency] = useState('')

  const handleMeasurementChange = (field, value) => {
    if (field !== 'notes') {
      const numeric = Number(value)
      if (value !== '' && (isNaN(numeric) || numeric < 1)) return
    }
    setMeasurements(prev => ({ ...prev, [field]: value }))
  }

  const handleImageUpload = (event) => {
    const files = Array.from(event.target.files)
    if (files.length + inspoImages.length > 3) {
      alert('Maximum 3 images allowed')
      return
    }

    const newImages = files.map(file => ({
      file,
      url: URL.createObjectURL(file)
    }))

    setInspoImages(prev => [...prev, ...newImages])
  }

  const removeImage = (index) => {
    setInspoImages(prev => {
      const newImages = [...prev]
      URL.revokeObjectURL(newImages[index].url)
      newImages.splice(index, 1)
      return newImages
    })
  }

  const isFormValid = () => {
    const requiredMeasurements = ['height', 'chest', 'waist', 'hips', 'shoulder', 'sleeve', 'inseam']
    const hasAllMeasurements = requiredMeasurements.every(key => measurements[key].trim())
    const hasImages = inspoImages.length > 0
    const hasDate = completionDate.trim()
    return hasAllMeasurements && hasImages && hasDate
  }

  const handleContinue = () => {
    const orderData = {
      ...location.state,
      measurements,
      inspoImages: inspoImages.map(img => img.file),
      completionDate,
      urgency
    }
    navigate('/customer/payment', { state: orderData })
  }

  const handleNumericChange = (setter) => (event) => {
    const value = event.target.value
    if (value === '') {
      setter('')
      return
    }
    const numeric = Number(value)
    setter(numeric >= 1 ? value : '')
  }

  const handleNumericKeyDown = (event) => {
    if (event.key === '-' || event.key.toLowerCase() === 'e') {
      event.preventDefault()
    }
  }

  return (
    <div className="min-h-screen bg-[#04111f] relative overflow-hidden pb-20">
      {/* Floating bubble decorations */}
      <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute bottom-32 right-16 w-20 h-20 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>
      <div className="absolute top-1/2 left-1/4 w-16 h-16 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]"></div>

      <div className="max-w-5xl mx-auto px-4 py-6 pb-20">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/customer/place-order')} className="mr-4">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-white text-base font-extrabold">Tailoring Order</h1>
          <div className="bg-[rgba(56,130,220,0.15)] border border-[rgba(56,130,220,0.3)] rounded-md px-2 py-1">
            <span className="text-[#85b7eb] text-[10px] font-bold">Custom fit</span>
          </div>
        </div>

        {/* Info banner */}
        <div className="bg-[rgba(24,95,165,0.12)] border border-[rgba(56,130,220,0.22)] rounded-[10px] p-2.5 mb-8">
          <div className="flex items-start">
            <div className="w-4 h-4 bg-[#3882dc] rounded-sm flex items-center justify-center mr-2 mt-0.5">
              <span className="text-white text-xs">!</span>
            </div>
            <p className="text-[#85b7eb] text-[11px] leading-tight">
              Tailoring requires your exact measurements, an inspiration image and a target date. None of these can be skipped.
            </p>
          </div>
        </div>

        {/* Section 1: Body measurements */}
        <div className="mb-8">
          <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3 flex items-center">
            <span className="text-red-400 mr-1">*</span> 01 — Body measurements
          </h2>

          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            {/* Body silhouette */}
            <div className="flex-1">
              <svg width="80" height="120" viewBox="0 0 80 120" className="mx-auto">
                {/* Body outline */}
                <path
                  d="M40 10 L50 20 L55 30 L55 80 L50 90 L30 90 L25 80 L25 30 L30 20 Z"
                  fill="none"
                  stroke="rgba(255,255,255,0.3)"
                  strokeWidth="2"
                />
                {/* Head */}
                <circle cx="40" cy="8" r="6" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                {/* Arms */}
                <line x1="25" y1="35" x2="15" y2="40" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                <line x1="55" y1="35" x2="65" y2="40" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                {/* Legs */}
                <line x1="35" y1="90" x2="30" y2="110" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                <line x1="45" y1="90" x2="50" y2="110" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />

                {/* Measurement labels */}
                <text x="65" y="35" fill="#4a90d9" fontSize="4" fontWeight="bold">Chest</text>
                <text x="65" y="50" fill="#4a90d9" fontSize="4" fontWeight="bold">Waist</text>
                <text x="65" y="65" fill="#4a90d9" fontSize="4" fontWeight="bold">Hips</text>
                <text x="20" y="25" fill="#4a90d9" fontSize="4" fontWeight="bold">Shoulder</text>
                <text x="10" y="75" fill="#4a90d9" fontSize="4" fontWeight="bold">Inseam</text>
              </svg>
            </div>

            {/* Measurement inputs */}
            <div className="flex-1 space-y-3">
              {/* Height */}
              <div>
                <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                  Height (cm)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    value={measurements.height}
                    onChange={(e) => handleMeasurementChange('height', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full pr-8 px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[rgba(255,255,255,0.5)] text-sm">cm</span>
                </div>
              </div>

              {/* Chest and Waist */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                    Chest (cm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={measurements.chest}
                    onChange={(e) => handleMeasurementChange('chest', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                </div>
                <div>
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                    Waist (cm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={measurements.waist}
                    onChange={(e) => handleMeasurementChange('waist', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                </div>
              </div>

              {/* Hips and Shoulder */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                    Hips (cm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={measurements.hips}
                    onChange={(e) => handleMeasurementChange('hips', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                </div>
                <div>
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                    Shoulder width (cm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={measurements.shoulder}
                    onChange={(e) => handleMeasurementChange('shoulder', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                </div>
              </div>

              {/* Sleeve and Inseam */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                    Sleeve length (cm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={measurements.sleeve}
                    onChange={(e) => handleMeasurementChange('sleeve', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                </div>
                <div>
                  <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                    Inseam length (cm)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={measurements.inseam}
                    onChange={(e) => handleMeasurementChange('inseam', e.target.value)}
                    onKeyDown={handleNumericKeyDown}
                    className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
                  />
                </div>
              </div>

              {/* Additional notes */}
              <div>
                <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-1">
                  Additional notes
                </label>
                <textarea
                  value={measurements.notes}
                  onChange={(e) => handleMeasurementChange('notes', e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)] resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Inspiration image */}
        <div className="mb-8">
          <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3 flex items-center">
            <span className="text-red-400 mr-1">*</span> 02 — Inspiration image
          </h2>

          {/* Upload area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-1.5 border-dashed border-[rgba(255,255,255,0.13)] rounded-[10px] p-4 bg-[rgba(255,255,255,0.03)] text-center cursor-pointer mb-4"
          >
            <div className="w-6 h-6 bg-[#3882dc] rounded-md flex items-center justify-center mx-auto mb-2">
              📷
            </div>
            <div className="text-[rgba(255,255,255,0.65)] font-bold text-sm mb-1">
              Upload or capture inspo image
            </div>
            <div className="text-[rgba(255,255,255,0.28)] text-[10px]">
              Show us what you want — screenshot, photo, magazine cut
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageUpload}
            className="hidden"
          />

          {/* Preview thumbnails */}
          {inspoImages.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {inspoImages.map((image, index) => (
                <div key={index} className="relative aspect-[3/4] bg-[rgba(56,130,220,0.07)] border border-[rgba(56,130,220,0.18)] rounded-md overflow-hidden">
                  <img
                    src={image.url}
                    alt={`Inspiration ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"
                  >
                    <span className="text-white text-xs">×</span>
                  </button>
                </div>
              ))}
              {Array.from({ length: 3 - inspoImages.length }).map((_, index) => (
                <div key={`empty-${index}`} className="aspect-[3/4] bg-[rgba(56,130,220,0.07)] border border-[rgba(56,130,220,0.18)] rounded-md"></div>
              ))}
            </div>
          )}
        </div>

        {/* Section 3: Expected completion date */}
        <div className="mb-8">
          <h2 className="text-[rgba(255,255,255,0.32)] text-[9px] uppercase tracking-[1.8px] mb-3 flex items-center">
            <span className="text-red-400 mr-1">*</span> 03 — Expected completion date
          </h2>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-2">
                Date needed by
              </label>
              <input
                type="date"
                value={completionDate}
                onChange={(e) => setCompletionDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
              />
            </div>
            <div>
              <label className="block text-[rgba(255,255,255,0.38)] text-[9px] uppercase tracking-[1.8px] mb-2">
                Urgency
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] text-white outline-none focus:border-[rgba(56,130,220,0.55)]"
              >
                <option value="">Select urgency</option>
                <option value="standard">Standard (7-14 days)</option>
                <option value="express">Express (3-6 days)</option>
                <option value="rush">Rush (1-2 days)</option>
              </select>
            </div>
          </div>

          {/* Warning for express/rush */}
          {(urgency === 'express' || urgency === 'rush') && (
            <div className="bg-[rgba(186,117,23,0.1)] border border-[rgba(186,117,23,0.25)] rounded-[10px] p-2.5">
              <p className="text-[#FAC775] text-[10px]">
                Rush and Express orders carry an additional surcharge. We will confirm availability after reviewing your order.
              </p>
            </div>
          )}
        </div>

        {/* Order summary */}
        <div className="bg-[rgba(56,130,220,0.07)] border border-[rgba(56,130,220,0.2)] rounded-xl p-4 mb-8">
          <div className="text-sm mb-2">
            <span className="text-[rgba(255,255,255,0.7)]">Service:</span>
            <span className="text-white ml-2">Custom tailoring</span>
          </div>
          <div className="text-sm mb-2">
            <span className="text-[rgba(255,255,255,0.7)]">Measurements:</span>
            <span className="text-white ml-2">
              {measurements.height && measurements.chest && measurements.waist && measurements.hips && measurements.shoulder && measurements.sleeve && measurements.inseam ? 'Complete' : 'Incomplete'}
            </span>
          </div>
          <div className="text-sm mb-2">
            <span className="text-[rgba(255,255,255,0.7)]">Inspo image:</span>
            <span className="text-white ml-2">{inspoImages.length} uploaded</span>
          </div>
          <div className="text-sm mb-3">
            <span className="text-[rgba(255,255,255,0.7)]">Expected date:</span>
            <span className="text-white ml-2">{completionDate || 'Not set'}</span>
          </div>
          <div className="text-[#4a90d9] font-extrabold text-sm">
            Estimated from R350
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
    </div>
  )
}
