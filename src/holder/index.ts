// src/holder/index.ts
import express from 'express';
import { dbConnection } from '../db/index.js';
import { createDid, getDid, getAllDids, updateDid, deleteDid } from '../shared/routes/didRoutes.js';
import { requestVcRoute } from './routes/requestVc.js';
import { listVcsRoute } from './routes/listVcs.js';
import { presentVcRoute } from './routes/presentVp.js';
import { deleteVcRoute } from './routes/deleteVc.js';

const app = express();
const PORT = process.env.PORT || 3001;
app.use(express.json());

app.post('/dids', createDid)
app.get('/dids/:id', getDid)
app.get('/dids', getAllDids)
app.patch('/dids/:id', updateDid)
app.delete('/dids/:id', deleteDid)

app.post('/request-vc', requestVcRoute);
app.get('/list-vcs', listVcsRoute);
app.post('/list-vcs', listVcsRoute);
app.post('/present-vc', presentVcRoute);
app.delete('/delete-vc', deleteVcRoute)


dbConnection.initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Wallet API listening at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Failed to initialize DB connection', err);
    process.exit(1);
  });