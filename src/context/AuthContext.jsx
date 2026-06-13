import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchUserProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      setProfileLoading(false)
      return null
    }

    setProfileLoading(true)

    try {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (!profileError && data) {
        setProfile(data)
        return data
      }

      const { data: driverData, error: driverError } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', userId)
        .single()

      if (!driverError && driverData) {
        const fallback = {
          id: userId,
          role: 'driver',
          full_name: driverData.full_name || driverData.name || null,
          phone: driverData.phone || null,
          email: driverData.email || null,
          profile_photo_url: driverData.profile_photo_url || driverData.photo_url || null,
        }
        setProfile(fallback)
        return fallback
      }

      setProfile(null)
      return null
    } catch {
      setProfile(null)
      return null
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      if (sessionError) {
        setError(sessionError)
        setLoading(false)
        setProfileLoading(false)
        return
      }

      const currentUser = session?.user ?? null
      setUser(currentUser)

      if (currentUser) {
        await fetchUserProfile(currentUser.id)
      } else {
        setProfile(null)
        setProfileLoading(false)
      }

      setLoading(false)
    }

    init()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const currentUser = session?.user ?? null
        setUser(currentUser)

        if (currentUser) {
          await fetchUserProfile(currentUser.id)
        } else {
          setProfile(null)
          setProfileLoading(false)
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [fetchUserProfile])

  const signUp = async ({ email, password, full_name, phone }) => {
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { role: 'customer', full_name: full_name ?? null, phone: phone ?? null },
        },
      })

      if (signUpError) return { data: null, error: signUpError }

      const userId = data.user?.id
      if (userId) {
        await supabase.from('profiles').upsert({
          id: userId,
          role: 'customer',
          full_name: full_name ?? null,
          phone: phone ?? null,
        })
      }

      return { data, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  const signIn = async ({ email, password }) => {
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (signInError) return { data: null, error: signInError }

      const currentUser = data.user ?? null
      setUser(currentUser)

      if (currentUser?.id) {
        await fetchUserProfile(currentUser.id)
      }

      return { data, error: null }
    } catch (err) {
      return { data: null, error: err }
    }
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Sign out error:', err)
    } finally {
      setUser(null)
      setProfile(null)
      setProfileLoading(false)
    }
  }

  const value = {
    user,
    profile,
    role: profile?.role ?? null,
    isCustomer: profile?.role === 'customer',
    isDriver: profile?.role === 'driver',
    isAdmin: profile?.role === 'admin',
    loading,
    profileLoading,
    error,
    signUp,
    signIn,
    signOut,
    fetchUserProfile,
    refreshProfile: () => (user?.id ? fetchUserProfile(user.id) : null),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
