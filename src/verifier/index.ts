// src/verifier/index.ts
import express from 'express';
import { initializeDatabases } from '../db/initialize.js';
import { createDidRouter } from '../shared/routes/didRouter.js';
import { requestPresentationRoute } from './routes/requestVp.js'
import { verifyPresentationRoute } from './routes/verifyVp.js'

const app = express();
const PORT = process.env.VERIFIER_PORT || 3003;
app.use(express.json());

// Use shared DID router
app.use(createDidRouter())

app.post('/request', requestPresentationRoute)
app.post('/verify', verifyPresentationRoute)

async function startServer() {
  try {
    await initializeDatabases({
      initializeBlockchain: true,
      runBlockchainMigrations: false, // Only run migrations once (in shared service)
    })

    app.listen(PORT, () => {
      console.log(`✅ Verifier API listening at http://localhost:${PORT}`);
    })
  } catch (err) {
    console.error('❌ Failed to start server', err);
    process.exit(1);
  }
}

startServer()