import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(Boolean).map(line => { const [k,...r] = line.split('='); return [k, r.join('=')] }))
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const driverId = '3fadd689-0a0f-4d9e-98f6-43916a3cfce4'
const { data, error } = await supabase.from('drivers').select('*').eq('id', driverId).limit(1)
console.log('error', error)
console.log(JSON.stringify(data, null, 2))
