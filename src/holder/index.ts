// src/holder/index.ts
import express from 'express';
import { dbConnection } from '../db';
import { createDid, getDid, getAllDids, updateDid, deleteDid } from '../shared/routes/didRoutes'
import { requestVcRoute } from './routes/requestVc';
import { listVcsRoute } from './routes/listVcs';
import { presentVcRoute } from './routes/presentVp';
import { deleteVcRoute } from './routes/deleteVc';
import { issueVcRoute } from '../issuer/routes/issueVc';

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