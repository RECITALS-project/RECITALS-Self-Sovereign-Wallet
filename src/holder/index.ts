// src/holder/index.ts
import express from 'express';
import { initializeDatabases } from '../db/initialize.js';
import { createDidRouter } from '../shared/routes/didRouter.js';
import { requestVcRoute } from './routes/requestVc.js';
import { listVcsRoute } from './routes/listVcs.js';
import { presentVcRoute } from './routes/presentVp.js';
import { submitVpRoute } from './routes/submitVp.js';
import { deleteVcRoute } from './routes/deleteVc.js';

const app = express();
const PORT = Number(process.env.HOLDER_PORT) || 3001;

// CORS: allow browser wallet (e.g. Vite dev server at localhost:5173)
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (_req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});
app.use(express.json());

// Use shared DID router
app.use(createDidRouter())

app.post('/request-vc', requestVcRoute);
app.get('/list-vcs', listVcsRoute);
app.post('/list-vcs', listVcsRoute);
app.post('/present-vc', presentVcRoute);
app.post('/submit-vp', submitVpRoute);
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
  if (reason instanceof Error) {
    console.error('Reason message:', reason.message);
    console.error('Reason stack:', reason.stack);
  }
  process.exit(1);
});

process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  if (err instanceof Error) {
    console.error('Error message:', err.message);
    console.error('Error stack:', err.stack);
  }
  process.exit(1);
});

startServer().catch((err) => {
  console.error('❌ Unhandled error in startServer:', err);
  process.exit(1);
})