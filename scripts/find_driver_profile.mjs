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

async function main() {
  const orderId = process.argv[2] || 'b701e276-3d6f-497d-8278-cfda5e1da26c'
  const { data: order, error: orderError } = await supabase.from('orders').select('id,driver_id,status').eq('id', orderId).single()
  console.log('order:', { orderError, order })

  const { data: profiles, error: profilesError } = await supabase.from('profiles').select('id,full_name,role').limit(20)
  console.log('profiles sample:', { profilesError, profiles })

  const { data: driverProfiles, error: driverProfilesError } = await supabase.from('profiles').select('id,full_name,role').ilike('role','%driver%').limit(20)
  console.log('driver profiles sample:', { driverProfilesError, driverProfiles })
}

main()
