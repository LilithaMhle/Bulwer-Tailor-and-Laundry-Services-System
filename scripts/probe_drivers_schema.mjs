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
if (!url || !key) { console.error('Missing env'); process.exit(1) }
const supabase = createClient(url, key)
const candidates = ['id','full_name','phone','email','user_id','created_at','updated_at','status']

async function main(){
  for (const col of candidates) {
    try {
      const { data, error } = await supabase.from('drivers').select(col).limit(1)
      console.log(`${col}:`, error ? `ERROR ${error.message}` : 'OK')
    } catch (e) {
      console.log(`${col}: EXCEPTION ${e.message}`)
    }
  }
  try {
    const { data, error } = await supabase.from('drivers').select('*').limit(10)
    console.log('drivers sample:', { error: error && error.message, data })
  } catch (e) {
    console.log('drivers sample exception', e.message)
  }
}

main()
