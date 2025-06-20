// src/issuer/index.ts
import express from 'express';
import { issueVcRoute } from './routes/issueVc';

const app = express();
app.use(express.json());

app.post('/issue-vc', issueVcRoute);

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`✅ Issuer API running at http://localhost:${PORT}`);
});
