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
  const candidates = ['id','email','aud','role','app_metadata','user_metadata','created_at','updated_at','last_sign_in_at','confirmed_at','confirmation_sent_at','phone','encrypted_password']
  for (const col of candidates) {
    try {
      const { data, error } = await supabase.from('users').select(col).limit(1)
      console.log(`${col}:`, error ? `ERROR ${error.message}` : 'OK')
    } catch (e) {
      console.log(`${col}: EXCEPTION ${e.message}`)
    }
  }
  try {
    const { data, error } = await supabase.from('users').select('id,email,role').limit(10)
    console.log('users sample:', { error: error && error.message, data })
  } catch (e) {
    console.log('users sample exception', e.message)
  }
}

main()
