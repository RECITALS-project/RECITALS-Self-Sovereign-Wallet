// src/holder/index.ts
import express from 'express';
import { initializeDatabases } from '../db/initialize.js';
import { createDidRouter } from '../shared/routes/didRouter.js';
import { requestVcRoute } from './routes/requestVc.js';
import { listVcsRoute } from './routes/listVcs.js';
import { presentVcRoute } from './routes/presentVp.js';
import { deleteVcRoute } from './routes/deleteVc.js';

const app = express();
const PORT = process.env.PORT || 3001;
app.use(express.json());

// Use shared DID router
app.use(createDidRouter())

app.post('/request-vc', requestVcRoute);
app.get('/list-vcs', listVcsRoute);
app.post('/list-vcs', listVcsRoute);
app.post('/present-vc', presentVcRoute);
app.delete('/delete-vc', deleteVcRoute)


async function startServer() {
  try {
    await initializeDatabases({
      initializeBlockchain: true,
      runBlockchainMigrations: false, // Only run migrations once (in shared service)
    })

    app.listen(PORT, () => {
      console.log(`✅ Wallet API listening at http://localhost:${PORT}`);
    })
  } catch (err) {
    console.error('❌ Failed to start server', err);
    if (err instanceof Error) {
      console.error('Error details:', err.message);
      console.error('Stack:', err.stack);
    }
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

startServer().catch((err) => {
  console.error('❌ Unhandled error in startServer:', err);
  process.exit(1);
})