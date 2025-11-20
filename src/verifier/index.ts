// src/verifier/index.ts
import express from 'express';
import { dbConnection } from '../db';
import { createDid } from './routes/createDid';
import {requestPresentationRoute} from './routes/requestVp'
import { verifyPresentationRoute } from './routes/verifyVp';

const app = express();
const PORT = process.env.VERIFIER_PORT || 3001;
app.use(express.json());

//Endpoint to receive and verify a VP
app.post('/create-did', createDid);
app.post('/request-vp', requestPresentationRoute);
app.post('/verify-vp', verifyPresentationRoute);


//Start the verifier server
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