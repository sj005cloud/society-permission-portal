import { config } from './config.js'
import { migrate } from './db.js'
import { seed } from './seed.js'
import { createApp } from './app.js'

try {
  await migrate()
  await seed()
} catch (e) {
  console.error(`\nCould not start the API: ${e?.code || ''} ${e?.message || e}`)
  console.error('Check that PostgreSQL is running and DATABASE_URL (backend/.env) is correct:')
  console.error(`  DATABASE_URL = ${config.databaseUrl.replace(/:\/\/([^:]+):[^@]*@/, '://$1:***@')}\n`)
  process.exit(1)
}
const app = createApp()
app.listen(config.port, () => console.log(`API listening on :${config.port}`))
