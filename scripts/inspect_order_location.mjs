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
const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY
if (!supabaseUrl || !supabaseKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)
const orderId = process.argv[2] || 'b701e276-3d6f-497d-8278-cfda5e1da26c'

async function main() {
  const { data: orderData, error: orderError } = await supabase.from('orders').select('id,driver_id,status').eq('id', orderId).single()
  console.log('order:', { orderError, orderData })
  if (orderError) {
    const { data: sampleOrders, error: sampleError } = await supabase.from('orders').select('id,driver_id,status').limit(10)
    console.log('sample orders:', { sampleError, sampleOrders })
    return
  }
  if (!orderData?.driver_id) {
    console.log('order has no driver assigned yet')
    return
  }

  const { data: locData, error: locError } = await supabase.from('driver_locations').select('*').eq('id', orderData.driver_id).limit(5)
  console.log('driver_locations:', { locError, locData })
}

main()
