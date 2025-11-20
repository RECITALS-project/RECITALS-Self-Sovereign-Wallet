import express from 'express';
import { dbConnection } from '../db';
// import {requestVcRoute} from "./routes/requestVc"
import { requestVcRoute } from '../holder/routes/requestVc';
// import { listVcsRoute } from './routes/listVcs';
import { listVcsRoute } from '../holder/routes/listVcs';
// import { createDid } from './routes/createDid';
import { createDid } from '../shared/routes/didRoutes';
// import { presentVcRoute } from './routes/presentVp';
import { presentVcRoute } from '../holder/routes/presentVp';
// import { deleteVcRoute } from './routes/deleteVc';
import { deleteVcRoute } from '../holder/routes/deleteVc';
// import {registerDid} from './routes/didRegistry'
// import {getDid} from './routes/didRegistry'
import { getDid } from '../shared/routes/didRoutes'

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }))  // Parse URL-encoded bodies

app.post('/create-did', createDid);
app.post('/request-vc', requestVcRoute);
app.get('/list-vcs', listVcsRoute);
app.post('/present-vc', presentVcRoute);
app.delete('/delete-vc', deleteVcRoute)
// app.post('/register-did', registerDid);
app.get('/did/:did', getDid);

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