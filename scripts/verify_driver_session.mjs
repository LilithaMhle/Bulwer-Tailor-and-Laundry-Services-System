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
if (!url || !key) { console.error('Missing env'); process.exit(1) }
const supabase = createClient(url, key)

const email = process.argv[2]
const password = process.argv[3]
const orderId = process.argv[4] || 'b701e276-3d6f-497d-8278-cfda5e1da26c'

if (!email || !password) {
  console.error('Usage: node verify_driver_session.mjs <email> <password> [orderId]')
  process.exit(1)
}

async function main() {
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
  console.log('signInError', signInError)
  console.log('signInData', signInData?.user?.id)
  if (signInError) process.exit(1)

  const userId = signInData?.user?.id
  const { data: profile, error: profileError } = await supabase.from('profiles').select('*').eq('id', userId).single()
  console.log('profile:', { profileError, profile })
  const { data: driver, error: driverError } = await supabase.from('drivers').select('*').eq('id', userId).single()
  console.log('driver:', { driverError, driver })
  const { data: location, error: locationError } = await supabase.from('driver_locations').select('*').eq('id', userId).single()
  console.log('location:', { locationError, location })
  const { data: order, error: orderError } = await supabase.from('orders').select('id,driver_id,status').eq('id', orderId).single()
  console.log('order:', { orderError, order })
}

main()
