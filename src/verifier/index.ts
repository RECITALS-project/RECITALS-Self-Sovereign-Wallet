// src/verifier/index.ts
import express from 'express';
import { dbConnection } from '../db/index.js';
import { createDid, getDid, getAllDids, updateDid, deleteDid } from '../shared/routes/didRoutes.js';

const app = express();
const PORT = process.env.VERIFIER_PORT || 3003;
app.use(express.json());

app.post('/dids', createDid)
app.get('/dids/:id', getDid)
app.get('/dids', getAllDids)
app.patch('/dids/:id', updateDid)
app.delete('/dids/:id', deleteDid)

dbConnection.initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Issuer API listening at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to initialize DB connection', err);
    process.exit(1);
  });