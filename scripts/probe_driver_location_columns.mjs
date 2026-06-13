import fs from 'fs'
import { createClient } from '@supabase/supabase-js'
// avoid external deps; use a generated id string
function makeId(){ return 'probe-' + Math.random().toString(36).slice(2,12) }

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
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY
if (!supabaseUrl || !supabaseKey) { console.error('Missing env'); process.exit(1) }
const supabase = createClient(supabaseUrl, supabaseKey)

const tryPayloads = [
  { lat: -33.9345, lng: 18.4233, updated_at: new Date().toISOString() },
  { latitude: -33.9345, longitude: 18.4233, updated_at: new Date().toISOString() },
  { driver_id: makeId(), lat: -33.9, lng: 18.4, updated_at: new Date().toISOString() },
  { driver: makeId(), lat: -33.9, lng: 18.4, updated_at: new Date().toISOString() },
  { driver_uuid: makeId(), lat: -33.9, lng: 18.4, updated_at: new Date().toISOString() },
  { user_id: makeId(), lat: -33.9, lng: 18.4, updated_at: new Date().toISOString() },
  { id: makeId(), lat: -33.9, lng: 18.4, updated_at: new Date().toISOString() }
]

async function main(){
  for (const p of tryPayloads) {
    try {
      console.log('Trying payload:', p)
      const { data, error } = await supabase.from('driver_locations').insert(p).limit(1)
      if (error) {
        console.log('-> error:', error.message)
      } else {
        console.log('-> success, inserted row:', data)
        process.exit(0)
      }
    } catch (e) {
      console.log('-> exception', e.message || e)
    }
  }
  console.log('No payload succeeded')
  process.exit(1)
}

main()
