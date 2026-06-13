import fs from 'fs'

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
if (!supabaseUrl) { console.error('Missing VITE_SUPABASE_URL'); process.exit(1) }

const args = process.argv.slice(2)
if (args.length < 2) {
  console.error('Usage: node assign_insert_rest_service.mjs <orderId> <serviceRoleKey> [lat] [lng]')
  process.exit(1)
}
const [orderId, serviceKey, latArg = '-33.9345', lngArg = '18.4233'] = args
const lat = parseFloat(latArg)
const lng = parseFloat(lngArg)

const projectHost = new URL(supabaseUrl).host // e.g., xnxb...supabase.co
const restBase = `https://${projectHost}/rest/v1`

async function run(){
  try{
    const driverId = crypto.randomUUID()
    console.log('Driver id:', driverId)

    // PATCH order
    const patchRes = await fetch(`${restBase}/orders?id=eq.${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify({ driver_id: driverId, status: 'driver_assigned' })
    })
    const patchText = await patchRes.text()
    console.log('PATCH orders status', patchRes.status, patchText)
    if (!patchRes.ok) process.exit(1)

    // POST driver_locations
    const insertRes = await fetch(`${restBase}/driver_locations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
        'Prefer': 'return=representation'
      },
      body: JSON.stringify([{ id: driverId, lat, lng, heading:0, updated_at: new Date().toISOString() }])
    })
    const insertText = await insertRes.text()
    console.log('POST driver_locations status', insertRes.status, insertText)
    process.exit(insertRes.ok ? 0 : 1)
  } catch(e){ console.error('Error', e); process.exit(1) }
}

run()
