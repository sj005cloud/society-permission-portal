import { config } from './config.js'
import { migrate } from './db.js'
import { seed } from './seed.js'
import { createApp } from './app.js'

await migrate()
await seed()
const app = createApp()
app.listen(config.port, () => console.log(`API listening on :${config.port}`))
