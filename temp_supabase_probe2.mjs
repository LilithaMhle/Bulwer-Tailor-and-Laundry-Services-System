import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(Boolean).map(line => { const [k,...r] = line.split('='); return [k, r.join('=')] }))
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const candidates = ['profile_photo_url','car_make','car_model','car_year','car_color','number_plate','license_number','rating','total_trips','car_photo_url','photo_url']
for (const col of candidates) {
  const { data, error, status } = await supabase.from('drivers').select(col).limit(1)
  console.log(col, 'status', status, 'error', error ? error.message : null, 'data', data)
}
