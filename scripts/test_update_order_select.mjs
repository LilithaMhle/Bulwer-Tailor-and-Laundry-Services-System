import fs from 'fs'
import { createClient } from '@supabase/supabase-js'
function loadEnvFile(path='.env'){try{const raw=fs.readFileSync(path,'utf8');raw.split(/\r?\n/).forEach(line=>{const m=line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);if(m){let val=m[2];if((val.startsWith('"')&&val.endsWith('"'))||(val.startsWith("'")&&val.endsWith("'"))){val=val.slice(1,-1);}if(!process.env[m[1]])process.env[m[1]]=val;}})}catch(e){console.error('Unable to load .env',e.message)}}
loadEnvFile()
const url=process.env.VITE_SUPABASE_URL
const key=process.env.VITE_SUPABASE_ANON_KEY
if(!url||!key){console.error('Missing env');process.exit(1)}
const supabase=createClient(url,key)
const orderId='b701e276-3d6f-497d-8278-cfda5e1da26c'
async function main(){
  const { data, error } = await supabase.from('orders').update({ status:'driver_assigned' }).eq('id', orderId).select()
  console.log('update select:', { error: error && error.message, data })
}
main()
