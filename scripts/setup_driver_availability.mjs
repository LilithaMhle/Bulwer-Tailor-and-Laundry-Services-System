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

const email = process.argv[2]
const password = process.argv[3]

if (!email || !password) {
  console.error('Usage: node setup_driver_availability.mjs <email> <password>')
  process.exit(1)
}

async function main() {
  console.log('Signing in as driver:', email)
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
  if (signInError) {
    console.error('Sign-in error:', signInError.message || signInError)
    process.exit(1)
  }
  const userId = signInData?.user?.id
  console.log('Signed in as:', userId)

  console.log('Checking for existing drivers row')
  const { data: existingDriver, error: checkError } = await supabase.from('drivers').select('*').eq('id', userId).single()
  if (checkError && checkError.message !== 'Results contain 0 rows') {
    console.error('Check error:', checkError.message)
    process.exit(1)
  }

  if (existingDriver) {
    console.log('Driver row exists. Updating is_online to true')
    const { data: updatedDriver, error: updateError } = await supabase
      .from('drivers')
      .update({ is_online: true })
      .eq('id', userId)
      .select()
    if (updateError) {
      console.error('Update error:', updateError.message)
      process.exit(1)
    }
    console.log('Driver updated:', updatedDriver)
  } else {
    console.log('No driver row exists. Creating one with is_online = true')
    const { data: newDriver, error: insertError } = await supabase
      .from('drivers')
      .insert({ id: userId, is_online: true })
      .select()
    if (insertError) {
      console.error('Insert error:', insertError.message)
      process.exit(1)
    }
    console.log('Driver created:', newDriver)
  }

  console.log('Fetching drivers visible to admin')
  const { data: drivers, error: driverError } = await supabase
    .from('drivers')
    .select('id, is_online')
    .order('id', { ascending: true })
  console.log('Available drivers:', { error: driverError && driverError.message, count: drivers?.length, drivers })
}

main()
