// src/issuer/index.ts
import express from 'express';
import { issueVcRoute } from './routes/issueVc';
import { createDid } from './routes/createDid';

const app = express();
const PORT = process.env.PORT || 3002;
app.use(express.json());

app.post('/issue-vc', issueVcRoute);
app.post('/create-did', createDid);

app.listen(PORT, () => {
  console.log(`✅ Issuer API running at http://localhost:${PORT}`);
});
