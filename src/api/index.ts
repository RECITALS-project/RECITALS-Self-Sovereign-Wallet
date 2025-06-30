import express from 'express';
import {requestVcRoute} from "./routes/requestVc"
import { listVcsRoute } from './routes/listVcs';
import { createDid } from './routes/createDid';
import { presentVcRoute } from './routes/presentVc';
import { deleteVcRoute } from './routes/deleteVc';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.post('/create-did', createDid);
app.post('/request-vc', requestVcRoute);
app.get('/list-vcs', listVcsRoute);
app.post('/present-vc', presentVcRoute);
app.delete('/delete-vc', deleteVcRoute)

app.listen(PORT, () => {
  console.log(`✅ Wallet API listening at http://localhost:${PORT}`);
});
