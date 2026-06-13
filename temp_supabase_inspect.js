import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
const env = Object.fromEntries(fs.readFileSync('.env','utf8').split(/\r?\n/).filter(Boolean).map(line => { const [k,...r] = line.split('='); return [k, r.join('=')] }))
const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
const table = 'drivers'
const { data, error } = await supabase
  .from('information_schema.columns')
  .select('column_name,data_type')
  .eq('table_name', table)
  .order('ordinal_position', { ascending: true })
console.log('error', error)
console.log(JSON.stringify(data, null, 2))
