import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { supabase } from '../../lib/supabase'
import BottomNav from '../../components/BottomNav'

let driverProfileCache = null
let driverProfileCacheUserId = null

export default function DriverProfile() {
  const { user, signOut, refreshProfile } = useAuth()
  const [driver, setDriver] = useState(null)
  const [reviews, setReviews] = useState([])
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState({ profile: false, car: false })
  const [uploadError, setUploadError] = useState(null)
  const [pageLoading, setPageLoading] = useState(true)
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    profile_photo_url: '',
    photo_url: '',
    car_photo_url: '',
    car_image_url: '',
    car_make: '',
    car_model: '',
    car_year: '',
    car_color: '',
    car_colour: '',
    number_plate: '',
    license_number: '',
  })

  useEffect(() => {
    if (!user?.id) return

    if (driverProfileCacheUserId === user.id && driverProfileCache) {
      setDriver(driverProfileCache.driver)
      setReviews(driverProfileCache.reviews)
      setFormData(driverProfileCache.formData)
      setPageLoading(false)
    }

    fetchDriverData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  const fetchDriverData = async () => {
    if (!user?.id) {
      setPageLoading(false)
      return
    }

    setPageLoading(true)
    setUploadError(null)

    try {
      const [driverResult, profileResult, completedOrdersResult, reviewResult] = await Promise.all([
        supabase.from('drivers').select('*').eq('id', user.id).single(),
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('orders').select('id, total_amount, created_at, status').eq('driver_id', user.id).in('status', ['delivered', 'collected_from_store']),
        supabase.from('reviews').select('id, rating, comment, created_at, customer_id').eq('driver_id', user.id).order('created_at', { ascending: false }).limit(5),
      ])

      const driverData = driverResult.data || {}
      const profileData = profileResult.data || {}
      const completedOrders = completedOrdersResult.data || []
      const reviewData = reviewResult.data || []

      const now = new Date()
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const startOfWeek = new Date(now)
      startOfWeek.setDate(now.getDate() - 7)
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

      const totals = completedOrders.reduce((acc, order) => {
        const amount = Number(order.total_amount || 0)
        const created = new Date(order.created_at)
        if (created >= startOfDay) acc.today += amount
        if (created >= startOfWeek) acc.week += amount
        if (created >= startOfMonth) acc.month += amount
        acc.total += amount
        return acc
      }, { total: 0, today: 0, week: 0, month: 0 })

      const merged = {
        id: user.id,
        full_name: profileData.full_name || driverData.full_name || driverData.name || '',
        phone: profileData.phone || driverData.phone || '',
        profile_photo_url: driverData.profile_photo_url || driverData.photo_url || profileData.profile_photo_url || '',
        car_photo_url: driverData.car_photo_url || driverData.car_image_url || '',
        car_make: driverData.car_make || '',
        car_model: driverData.car_model || '',
        car_year: driverData.car_year || '',
        car_color: driverData.car_color || driverData.car_colour || '',
        car_colour: driverData.car_colour || '',
        number_plate: driverData.number_plate || '',
        license_number: driverData.license_number || '',
        rating: driverData.rating || 0,
        is_online: driverData.is_online || false,
        earnings_today: totals.today,
        earnings_week: totals.week,
        earnings_month: totals.month,
        total_trips: completedOrders.length,
      }

      setDriver(merged)
      setReviews(reviewData)
      setFormData((prev) => ({
        ...prev,
        full_name: merged.full_name,
        phone: merged.phone,
        profile_photo_url: merged.profile_photo_url,
        photo_url: merged.profile_photo_url,
        car_photo_url: merged.car_photo_url,
        car_image_url: merged.car_photo_url,
        car_make: merged.car_make,
        car_model: merged.car_model,
        car_year: merged.car_year,
        car_color: merged.car_color,
        car_colour: merged.car_colour,
        number_plate: merged.number_plate,
        license_number: merged.license_number,
      }))

      driverProfileCache = {
        driver: merged,
        reviews: reviewData,
        formData: {
          full_name: merged.full_name,
          phone: merged.phone,
          profile_photo_url: merged.profile_photo_url,
          photo_url: merged.profile_photo_url,
          car_photo_url: merged.car_photo_url,
          car_image_url: merged.car_photo_url,
          car_make: merged.car_make,
          car_model: merged.car_model,
          car_year: merged.car_year,
          car_color: merged.car_color,
          car_colour: merged.car_colour,
          number_plate: merged.number_plate,
          license_number: merged.license_number,
        },
      }
      driverProfileCacheUserId = user.id
    } catch (err) {
      setUploadError(err?.message || 'Failed to load profile data.')
    } finally {
      setPageLoading(false)
    }
  }

  const uploadPhotoToBucket = async (file, bucket) => {
    if (!file || !user?.id) return null
    setUploadError(null)
    const filePath = `${user.id}/${Date.now()}-${file.name}`
    const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, file, { upsert: true })
    if (uploadError) {
      setUploadError(uploadError.message || 'Upload failed')
      return null
    }
    const { data: publicUrlData, error: publicUrlError } = supabase.storage.from(bucket).getPublicUrl(filePath)
    if (publicUrlError) {
      setUploadError(publicUrlError.message || 'Failed to get URL')
      return null
    }
    return publicUrlData.publicUrl
  }

  const saveDriverPhotoUrls = async (fields) => {
    if (!user?.id) return null
    const payload = { id: user.id, ...fields }
    const { data, error } = await supabase.from('drivers').upsert(payload).select()
    if (error) {
      setUploadError(error.message || 'Unable to save photo links')
      return null
    }
    if (data && data.length) {
      setDriver((prev) => ({ ...(prev || {}), ...data[0] }))
    }
    await fetchDriverData()
    return data
  }

  const handleProfilePhotoChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading((s) => ({ ...s, profile: true }))
    try {
      const publicUrl = await uploadPhotoToBucket(file, 'driver-photos')
      if (publicUrl) {
        setFormData((f) => ({ ...f, profile_photo_url: publicUrl, photo_url: publicUrl }))
        await saveDriverPhotoUrls({ profile_photo_url: publicUrl, photo_url: publicUrl })
      }
    } finally {
      setUploading((s) => ({ ...s, profile: false }))
    }
  }

  const handleCarPhotoChange = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading((s) => ({ ...s, car: true }))
    try {
      const publicUrl = await uploadPhotoToBucket(file, 'car-photos')
      if (publicUrl) {
        setFormData((f) => ({ ...f, car_photo_url: publicUrl, car_image_url: publicUrl }))
        await saveDriverPhotoUrls({ car_photo_url: publicUrl, car_image_url: publicUrl })
      }
    } finally {
      setUploading((s) => ({ ...s, car: false }))
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setUploadError(null)

    try {
      await supabase.from('profiles').upsert({ id: user.id, full_name: formData.full_name || null, phone: formData.phone || null })

      const upsertPayload = { id: user.id }
      const allowedFields = ['profile_photo_url', 'photo_url', 'car_photo_url', 'car_image_url', 'full_name', 'phone', 'car_make', 'car_model', 'car_year', 'number_plate', 'license_number', 'car_color']
      allowedFields.forEach((key) => {
        if (formData[key]) upsertPayload[key] = formData[key]
      })

      if (Object.keys(upsertPayload).length > 1) {
        const { error } = await supabase.from('drivers').upsert(upsertPayload)
        if (error) throw error
      }

      refreshProfile?.()
      await fetchDriverData()
      setIsEditing(false)
    } catch (err) {
      setUploadError(err?.message || 'Failed to save profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleInputChange = (field, value) => setFormData((prev) => ({ ...prev, [field]: value }))

  if (pageLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#04111f' }}>
        <div className="w-12 h-12 rounded-full border-2 animate-spin" style={{ borderColor: 'rgba(56,130,220,0.2)', borderTopColor: '#3882dc' }} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#04111f] pb-24" style={{ paddingBottom: 120 }}>
      <div className="relative">
        <div className="absolute top-16 left-10 w-32 h-32 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />
        <div className="absolute bottom-28 right-16 w-24 h-24 rounded-full bg-[rgba(24,95,165,0.07)] border border-[rgba(24,95,165,0.13)]" />

        <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-white text-2xl font-extrabold">Driver Profile</h1>
              <p className="text-[13px] text-[rgba(255,255,255,0.55)] mt-1">Update your driver profile, car details, and recent review history.</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button onClick={() => setIsEditing((prev) => !prev)} className="btn-glow" style={{ padding: '10px 16px', fontSize: 12 }}>
                {isEditing ? 'Cancel' : 'Edit Profile'}
              </button>
              <button onClick={signOut} className="btn-glow" style={{ padding: '10px 16px', fontSize: 12, background: 'rgba(224,86,86,0.85)' }}>
                Logout
              </button>
            </div>
          </div>

          <div className="rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-6 space-y-6">
            <div className="flex flex-col gap-5">
            <div className="space-y-4">
              <div className="w-24 h-24 rounded-[28px] bg-[#0d244d] border border-[rgba(56,130,220,0.3)] overflow-hidden flex items-center justify-center">
                {driver.profile_photo_url ? (
                  <img src={driver.profile_photo_url} alt={driver.full_name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl text-white">{(driver.full_name || 'D')[0].toUpperCase()}</span>
                )}
              </div>
              {isEditing && (
                <label className="btn-glow inline-flex items-center justify-center" style={{ padding: '10px 14px', cursor: 'pointer' }}>
                  {uploading.profile ? 'Uploading...' : 'Upload Profile Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleProfilePhotoChange}
                    className="hidden"
                    disabled={uploading.profile}
                  />
                </label>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-white text-xl font-extrabold truncate">{driver.full_name || 'Your Name'}</h2>
                <span className={`pill ${driver.is_online ? 'pill-green' : 'pill-gray'}`}>
                  {driver.is_online ? 'Online' : 'Offline'}
                </span>
              </div>
              <p className="text-[rgba(255,255,255,0.55)] text-sm">{user?.email || 'No email available'}</p>
              <p className="text-[rgba(255,255,255,0.55)] text-sm">{driver.phone || 'No phone number set'}</p>
            </div>
          </div>

            <div className="grid gap-4">
              {[
                { label: 'Today', value: `R${driver.earnings_today || 0}` },
                { label: 'This Week', value: `R${driver.earnings_week || 0}` },
                { label: 'This Month', value: `R${driver.earnings_month || 0}` },
              ].map((card) => (
                <div key={card.label} className="rounded-3xl bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] p-4">
                  <div className="text-[rgba(255,255,255,0.55)] text-[11px] uppercase tracking-[1.8px] mb-2">{card.label}</div>
                  <div className="text-white text-lg font-bold">{card.value}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-6 space-y-6">
            <div className="space-y-4">
              <div>
                <div className="text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px] mb-2">Vehicle details</div>
                <div className="text-white text-sm font-semibold">{[driver.car_make, driver.car_model].filter(Boolean).join(' ') || 'Not set'}</div>
                <div className="mt-2 text-[rgba(255,255,255,0.55)] text-sm">Year: {driver.car_year || 'Not set'}</div>
                <div className="text-[rgba(255,255,255,0.55)] text-sm">Color: {driver.car_color || 'Not set'}</div>
                <div className="text-[rgba(255,255,255,0.55)] text-sm">Plate: {driver.number_plate || 'Not set'}</div>
              </div>
              <div>
                <div className="text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px] mb-2">Driver stats</div>
                <div className="text-white text-sm font-semibold">{driver.total_trips || 0} completed trips</div>
                <div className="mt-2 text-[rgba(255,255,255,0.55)] text-sm">Rating: {driver.rating ? `${driver.rating.toFixed(1)} / 5.0` : 'No ratings yet'}</div>
                <div className="mt-2 text-[rgba(255,255,255,0.55)] text-sm">Licence: {driver.license_number || 'Not set'}</div>
              </div>
            </div>
          </div>

          <div className="rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-6 space-y-6">
            <div className="space-y-4">
              {isEditing ? (
                <div className="space-y-4">
                  {[
                    { label: 'Full Name', field: 'full_name', type: 'text' },
                    { label: 'Phone', field: 'phone', type: 'text' },
                    { label: 'Car Make', field: 'car_make', type: 'text' },
                    { label: 'Car Model', field: 'car_model', type: 'text' },
                    { label: 'Year', field: 'car_year', type: 'number' },
                    { label: 'Color', field: 'car_color', type: 'text' },
                    { label: 'Plate Number', field: 'number_plate', type: 'text' },
                    { label: 'License Number', field: 'license_number', type: 'text' },
                  ].map((item) => (
                    <div key={item.field} className="space-y-2">
                      <label className="block text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px]">{item.label}</label>
                      <input
                        type={item.type}
                        value={formData[item.field]}
                        onChange={(e) => handleInputChange(item.field, e.target.value)}
                        className="w-full rounded-2xl border border-[rgba(255,255,255,0.12)] bg-[rgba(255,255,255,0.05)] px-4 py-3 text-white outline-none"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-3xl bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] p-5">
                    <div className="text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px] mb-2">Full Name</div>
                    <div className="text-white text-sm font-semibold">{driver.full_name || 'Not set'}</div>
                  </div>
                  <div className="rounded-3xl bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] p-5">
                    <div className="text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px] mb-2">Phone</div>
                    <div className="text-white text-sm font-semibold">{driver.phone || 'Not set'}</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-6 space-y-6">
            <div>
              <div className="text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px] mb-2">Car image</div>
              <div className="text-white text-sm font-semibold">{driver.car_photo_url ? 'Uploaded' : 'Not uploaded'}</div>
            </div>
            <div className="w-full rounded-3xl border border-[rgba(255,255,255,0.1)] bg-[#0a1d3c] overflow-hidden flex items-center justify-center" style={{ minHeight: 200 }}>
              {driver.car_photo_url ? (
                <img src={driver.car_photo_url} alt="Car" className="w-full h-full object-cover" />
              ) : (
                <div className="text-[rgba(255,255,255,0.4)] text-sm text-center px-4 py-10">
                  No car photo uploaded yet.
                </div>
              )}
            </div>
            {isEditing && (
              <label className="btn-glow flex items-center justify-center" style={{ padding: '12px 16px', cursor: 'pointer' }}>
                {uploading.car ? 'Uploading...' : 'Upload Car Photo'}
                <input type="file" accept="image/*" capture="environment" onChange={handleCarPhotoChange} className="hidden" disabled={uploading.car} />
              </label>
            )}
          </div>

          <div className="rounded-[32px] border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[rgba(255,255,255,0.55)] text-[10px] uppercase tracking-[1.8px]">Recent reviews</div>
                <div className="text-white text-sm font-semibold mt-2">{reviews.length} latest review{reviews.length === 1 ? '' : 's'}</div>
              </div>
            </div>

            <div className="space-y-3">
              {reviews.length > 0 ? (
                reviews.map((review) => (
                  <div key={review.id} className="rounded-3xl border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.04)] p-4">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="text-[#a9d0ff] font-bold">{review.rating}/5</span>
                      <span className="text-[rgba(255,255,255,0.45)] text-[11px]">{new Date(review.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[rgba(255,255,255,0.7)] text-sm">{review.comment || 'No comment provided.'}</p>
                  </div>
                ))
              ) : (
                <div className="text-[rgba(255,255,255,0.55)] text-sm">No reviews yet. Deliveries will appear here once customers leave feedback.</div>
              )}
            </div>
          </div>

          {uploadError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {uploadError}
            </div>
          )}

          {isEditing && (
            <button onClick={handleSave} disabled={saving || uploading.profile || uploading.car} className="w-full py-3 rounded-3xl bg-[#3882dc] text-white font-extrabold text-sm disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  )
}
