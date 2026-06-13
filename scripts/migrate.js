import fs from 'fs'
import path from 'path'
import { Client } from 'pg'

async function run() {
  const dbUrl = process.env.SUPABASE_DB_URL
  if (!dbUrl) {
    console.error('Please set SUPABASE_DB_URL env var to your Supabase Postgres connection string')
    process.exit(1)
  }

  const client = new Client({ connectionString: dbUrl })
  await client.connect()

  const migrationsDir = path.join(process.cwd(), 'migrations')
  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort()
  for (const file of files) {
    const full = path.join(migrationsDir, file)
    const sql = fs.readFileSync(full, 'utf8')
    console.log('Running', file)
    try {
      await client.query(sql)
      console.log('OK', file)
    } catch (e) {
      console.error('Migration failed:', file, e.message)
      await client.end()
      process.exit(1)
    }
  }

  await client.end()
  console.log('Migrations complete')
}

run().catch((e) => { console.error(e); process.exit(1) })
