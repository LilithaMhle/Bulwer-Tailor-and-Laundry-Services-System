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

async function main() {
  const orderId = process.argv[2] || 'b701e276-3d6f-497d-8278-cfda5e1da26c'
  const { data: order, error: orderError } = await supabase.from('orders').select('id,driver_id,status').eq('id', orderId)
  console.log('order:', { orderError, order })
  if (order && order.length) {
    const driverId = order[0].driver_id
    if (driverId) {
      const [{ data: profile, error: profileError }] = [await supabase.from('profiles').select('*').eq('id', driverId).single()]
      const [{ data: driver, error: driverError }] = [await supabase.from('drivers').select('*').eq('id', driverId).single()]
      const [{ data: location, error: locationError }] = [await supabase.from('driver_locations').select('*').eq('id', driverId).single()]
      console.log('profile:', { profileError, profile })
      console.log('driver:', { driverError, driver })
      console.log('location:', { locationError, location })
    }
  }
}

main()
