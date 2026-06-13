import fs from 'fs'
import { createClient } from '@supabase/supabase-js'

function loadEnvFile(path = '.env') {
  try {
    const raw = fs.readFileSync(path, 'utf8')
    raw.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (m) {
        let val = m[2]
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1)
        }
        if (!process.env[m[1]]) process.env[m[1]] = val
      }
    })
  } catch (e) {
    console.error('Unable to load .env', e.message)
  }
}

loadEnvFile()
const url = process.env.VITE_SUPABASE_URL
const key = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}
const supabase = createClient(url, key)
const orderId = process.argv[2] || 'b701e276-3d6f-497d-8278-cfda5e1da26c'
const email = `driver-test-${Date.now()}@example.com`
const password = 'Password123!'

async function main() {
  console.log('Creating auth user for driver:', email)
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: 'driver',
        full_name: 'Test Driver',
        phone: '+0000000000',
      },
    },
  })

  if (signUpError) {
    console.error('Sign-up error:', signUpError.message || signUpError)
    process.exit(1)
  }
  const userId = signUpData?.user?.id
  console.log('Created user id:', userId)

  console.log('Upserting profile row')
  const { data: profileData, error: profileError } = await supabase.from('profiles').upsert({
    id: userId,
    role: 'driver',
    full_name: 'Test Driver',
    phone: '+0000000000',
  })
  if (profileError) {
    console.error('Profile upsert error:', profileError.message || profileError)
    process.exit(1)
  }
  console.log('Profile upserted:', profileData)

  console.log('Assigning order', orderId)
  const { data: orderData, error: orderError } = await supabase.from('orders').update({
    driver_id: userId,
    status: 'driver_assigned',
  }).eq('id', orderId)

  if (orderError) {
    console.error('Order update error:', orderError.message || orderError)
  } else {
    console.log('Order updated:', orderData)
  }

  console.log('Inserting drivers row for id', userId)
  const { data: driverData, error: driverError } = await supabase.from('drivers').insert({ id: userId }).select()
  if (driverError) {
    console.error('Drivers insert error:', driverError.message || driverError)
    process.exit(1)
  }
  console.log('Drivers row inserted:', driverData)

  console.log('Inserting driver location row')
  const { data: locData, error: locError } = await supabase.from('driver_locations').insert({
    id: userId,
    lat: -33.9345,
    lng: 18.4233,
    heading: 0,
    updated_at: new Date().toISOString(),
  }).select()

  if (locError) {
    console.error('Location insert error:', locError.message || locError)
    process.exit(orderError ? 1 : 0)
  }
  console.log('Location inserted:', locData)
}

main()
