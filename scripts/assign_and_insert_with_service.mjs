import fs from 'fs'
import { createClient } from '@supabase/supabase-js'

function loadEnvFile(path = '.env') {
  try {
    const raw = fs.readFileSync(path, 'utf8')
    raw.split(/\r?\n/).forEach((line) => {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (m) {
        const key = m[1]
        let val = m[2]
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1)
        }
        if (!process.env[key]) process.env[key] = val
      }
    })
  } catch (e) {}
}

loadEnvFile()
const supabaseUrl = process.env.VITE_SUPABASE_URL
if (!supabaseUrl) { console.error('Missing VITE_SUPABASE_URL in env or .env'); process.exit(1) }

const args = process.argv.slice(2)
if (args.length < 2) {
  console.error('Usage: node assign_and_insert_with_service.mjs <orderId> <serviceRoleKey> [lat] [lng]')
  process.exit(1)
}
const [orderId, serviceKey, latArg = '-33.9345', lngArg = '18.4233'] = args
const lat = parseFloat(latArg)
const lng = parseFloat(lngArg)

const supabase = createClient(supabaseUrl, serviceKey)

async function main(){
  try {
    // generate driver id
    const driverId = crypto.randomUUID()
    console.log('Generated driver id:', driverId)

    // assign driver to order
    const { data: upd, error: updErr } = await supabase.from('orders').update({ driver_id: driverId, status: 'driver_assigned' }).eq('id', orderId)
    if (updErr) { console.error('Order update error:', updErr); process.exit(1) }
    console.log('Assigned driver to order:', upd)

    // insert driver location row using id as uuid
    const payload = { id: driverId, lat, lng, heading: 0, updated_at: new Date().toISOString() }
    const { data: locData, error: locErr } = await supabase.from('driver_locations').insert(payload).select()
    if (locErr) { console.error('Insert location error:', locErr); process.exit(1) }
    console.log('Inserted driver_locations row:', locData)

    process.exit(0)
  } catch (e) {
    console.error('Exception', e)
    process.exit(1)
  }
}

main()
