// src/issuer/index.ts
import express from 'express';
import { initializeDatabases } from '../db/initialize.js'
import { createDidRouter } from '../shared/routes/didRouter.js'
import { issueVcRoute } from './routes/issueVc.js'

const app = express()
app.use(express.json())

// Use shared DID router
app.use(createDidRouter())

app.post('/issue-vc', issueVcRoute)

const PORT = process.env.ISSUER_PORT || 3002

async function start() {
  try {
    await initializeDatabases({
      initializeBlockchain: true,
      runBlockchainMigrations: false, // Only run migrations once (in shared service)
    })

    app.listen(PORT, () => {
      console.log(`✅ Issuer API listening at http://localhost:${PORT}`)
    })
  } catch (err) {
    console.error('❌ Failed to start issuer:', err)
    process.exit(1)
  }
}

start()
