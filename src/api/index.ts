import express from 'express';
import { dbConnection } ;
// import {requestVcRoute} from "./routes/requestVc"
import { requestVcRoute } ;
// import { listVcsRoute } from './routes/listVcs';
import { listVcsRoute } ;
// import { createDid } from './routes/createDid';
import { createDid } ;
// import { presentVcRoute } from './routes/presentVp';
import { presentVcRoute } ;
// import { deleteVcRoute } from './routes/deleteVc';
import { deleteVcRoute } ;
// import {registerDid} from './routes/didRegistry'
// import {getDid} from './routes/didRegistry'
import { getDid } 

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