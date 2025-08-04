// src/issuer/index.ts
import express from 'express';
import { dbConnection } from '../db';
import { issueVcRoute } from './routes/issueVc';
import { createDid } from './routes/createDid';

const app = express();
const PORT = process.env.PORT || 3002;
app.use(express.json());

app.post('/issue-vc', issueVcRoute);
app.post('/create-did', createDid);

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