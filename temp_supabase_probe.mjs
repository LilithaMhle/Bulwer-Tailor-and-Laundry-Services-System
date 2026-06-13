import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(Boolean).map(line => { const [k,...r] = line.split('='); return [k, r.join('=')] }))
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const candidates = ['id','user_id','full_name','phone','phone_number','is_online','is_active','name','driver_id','profile_id','created_at','updated_at','photo_url','car_photo_url','license_number']
for (const col of candidates) {
  const { data, error, status } = await supabase.from('drivers').select(col).limit(1)
  console.log(col, 'status', status, 'error', error ? error.message : null, 'data', data)
}
