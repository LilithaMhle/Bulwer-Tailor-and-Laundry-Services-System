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

const candidates = [
  'id', 'full_name', 'role', 'first_name', 'last_name', 'name',
  'phone', 'username', 'email', 'avatar_url', 'address', 'city', 'country',
  'postal_code', 'created_at', 'updated_at', 'is_driver', 'is_active', 'status',
  'user_id', 'profile_type', 'type', 'display_name', 'provider', 'auth_id'
]

async function main() {
  for (const col of candidates) {
    try {
      const { data, error } = await supabase.from('profiles').select(col).limit(1)
      if (error) {
        console.log(`column ${col}: ERROR ${error.message}`)
      } else {
        console.log(`column ${col}: OK`)    
      }
    } catch (e) {
      console.log(`column ${col}: EXCEPTION ${e.message}`)
    }
  }
}

main()
