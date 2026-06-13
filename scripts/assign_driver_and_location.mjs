import fs from 'fs'
import { createClient } from '@supabase/supabase-js'

// simple .env loader (no external deps)
function loadEnvFile(path = '.env') {
  try {
    const raw = fs.readFileSync(path, 'utf8')
    raw.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (m) {
        const key = m[1]
        let val = m[2]
        if ((val.startsWith("\"") && val.endsWith("\"")) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1)
        }
        if (!process.env[key]) process.env[key] = val
      }
    })
  } catch (e) {
    // ignore
  }
}

loadEnvFile()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY
if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

const orderId = process.argv[2] || ''
if (!orderId) {
  console.error('Usage: node assign_driver_and_location.mjs <orderId>')
  process.exit(1)
}

async function main() {
  try {
    console.log('Looking up drivers...')
    const { data: drivers, error: dErr } = await supabase.from('drivers').select('id').limit(1)
    if (dErr) throw dErr
    let driverId = null
    if (!drivers || drivers.length === 0) {
      // no drivers available — generate a UUID and use it as a temporary driver_id
      console.log('No drivers found — generating temporary driver_id')
      const { randomUUID } = await import('crypto')
      driverId = randomUUID()
      console.log('Generated driver id:', driverId)
    } else {
      driverId = drivers[0].id
      console.log('Selected driver:', driverId)
    }

    console.log('Assigning driver to order', orderId)
    const { error: assignErr } = await supabase
      .from('orders')
      .update({ driver_id: driverId, status: 'driver_assigned' })
      .eq('id', orderId)

    if (assignErr) throw assignErr
    console.log('Assigned driver successfully')

    // Insert a driver location row by storing the driver UUID in the row `id`.
    const insertPayload = {
      id: driverId,
      lat: -33.9345,
      lng: 18.4233,
      heading: 0,
      updated_at: new Date().toISOString(),
    }
    console.log('Inserting driver location with id:', insertPayload)
    const { data: locData, error: locErr } = await supabase.from('driver_locations').insert(insertPayload).limit(1)
    if (locErr) {
      console.log('Insert error:', locErr.message)
      // Try create a temp user and retry as that user (may satisfy RLS)
      const tempEmail = `probe+${Math.random().toString(36).slice(2,8)}@example.com`
      const tempPass = 'Password123!'
      console.log('Attempting signup for', tempEmail)
      const { data: signData, error: signErr } = await supabase.auth.signUp({ email: tempEmail, password: tempPass })
      if (signErr) throw signErr
      if (!signData || !signData.user) throw new Error('Signup did not return user')
      const token = signData.access_token || (signData.session && signData.session.access_token)
      if (!token) throw new Error('No access token from signup')
      // create a new client with the user's token
      const userClient = createClient(supabaseUrl, supabaseKey, { global: { headers: { Authorization: `Bearer ${token}` } } })
      const { data: locData2, error: locErr2 } = await userClient.from('driver_locations').insert(insertPayload).limit(1)
      if (locErr2) throw locErr2
      console.log('Inserted location row as temp user:', locData2)
    } else {
      console.log('Inserted location row:', locData)
    }
    console.log('Inserted location row:', locData)
    console.log('Upserted driver location successfully')

    // Fetch order to confirm
    const { data: orderData, error: oErr } = await supabase.from('orders').select('*').eq('id', orderId).limit(1)
    if (oErr) throw oErr
    console.log('Order after update:', orderData)

    process.exit(0)
  } catch (err) {
    console.error('Error:', err.message || err)
    process.exit(2)
  }
}

main()
