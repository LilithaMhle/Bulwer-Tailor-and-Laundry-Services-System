import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'

export function useDriverLocation({ driverId, enabled }) {
  const [location, setLocation] = useState(null)
  const [error, setError] = useState(null)
  const [isTracking, setIsTracking] = useState(false)
  const watcherId = useRef(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (watcherId.current !== null) {
        navigator.geolocation.clearWatch(watcherId.current)
        watcherId.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!enabled || !driverId || typeof navigator === 'undefined' || !navigator.geolocation) {
      setIsTracking(false)
      return undefined
    }

    let localWatcher = null

    const startWatcher = async () => {
      setError(null)
      setIsTracking(false)

      // Permissions API: attempt to detect explicit denial and trigger prompt when needed
      try {
        if (navigator.permissions && navigator.permissions.query) {
          try {
            const perm = await navigator.permissions.query({ name: 'geolocation' })
            if (perm.state === 'denied') {
              if (mounted.current) setError('Location permission denied. Enable location for this site in your browser settings.')
              return
            }

            if (perm.state === 'prompt') {
              // trigger a prompt by requesting a one-time position; handle any immediate denial
              await new Promise((resolve) => {
                navigator.geolocation.getCurrentPosition(
                  () => resolve(),
                  (err) => { if (mounted.current) setError(err?.message || 'Location permission denied'); resolve() },
                  { enableHighAccuracy: true, timeout: 10000 }
                )
              })

              // re-check permission after prompting
              const perm2 = await navigator.permissions.query({ name: 'geolocation' })
              if (perm2.state === 'denied') {
                if (mounted.current) setError('Location permission denied. Enable location for this site in your browser settings.')
                return
              }
            }
          } catch (permErr) {
            console.warn('Permissions API check failed:', permErr)
            // continue and let watchPosition prompt if possible
          }
        }
      } catch (e) {
        console.warn('Permission detection failed:', e)
      }

      // Start watching position; this will request permission if still needed
      localWatcher = navigator.geolocation.watchPosition(
        async (position) => {
          const payload = {
            id: driverId,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            heading: position.coords.heading ?? 0,
            updated_at: new Date().toISOString(),
          }

          setLocation(payload)

          try {
            await supabase
              .from('driver_locations')
              .upsert(payload, { onConflict: ['id'] })
          } catch (writeError) {
            console.error('Driver location update failed:', writeError)
            if (mounted.current) {
              setError(writeError.message || 'Unable to update driver location')
            }
          }

          if (mounted.current) {
            setIsTracking(true)
          }
        },
        (positionError) => {
          console.warn('Geolocation watch error:', positionError)
          if (mounted.current) {
            setError(positionError.message)
            setIsTracking(false)
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 10000,
        }
      )

      watcherId.current = localWatcher
    }

    startWatcher()

    return () => {
      if (watcherId.current !== null) {
        try { navigator.geolocation.clearWatch(watcherId.current) } catch (e) { /* ignore */ }
        watcherId.current = null
      }
      if (mounted.current) {
        setIsTracking(false)
      }
    }
  }, [driverId, enabled])

  return { location, error, isTracking }
}

export function useLiveDriverLocation(driverId) {
  const [location, setLocation] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!driverId) return undefined
    let active = true

    const loadLocation = async () => {
      const { data, error: fetchError } = await supabase
        .from('driver_locations')
        .select('*')
        .eq('id', driverId)
        .single()

      if (fetchError && fetchError.message !== 'Results contain 0 rows') {
        console.warn('Live driver location fetch error:', fetchError)
        if (active) setError(fetchError.message)
        return
      }

      if (active && data) {
        setLocation(data)
      }
    }

    loadLocation()

    const channel = supabase
      .channel(`live-driver-location-${driverId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'driver_locations', filter: `id=eq.${driverId}` },
        (payload) => {
          if (active) setLocation(payload.new)
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'driver_locations', filter: `id=eq.${driverId}` },
        (payload) => {
          if (active) setLocation(payload.new)
        }
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(channel)
    }
  }, [driverId])

  return { location, error }
}
