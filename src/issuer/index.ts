// src/issuer/index.ts
import express from 'express';
import { dbConnection } from '../db/index.js'
import { createDid, getDid, getAllDids, updateDid, deleteDid } from '../shared/routes/didRoutes.js'
import { issueVcRoute } from './routes/issueVc.js'

const app = express()
app.use(express.json())

app.post('/dids', createDid)
app.get('/dids/:id', getDid)
app.get('/dids', getAllDids)
app.patch('/dids/:id', updateDid)
app.delete('/dids/:id', deleteDid)

app.post('/issue-vc', issueVcRoute)

const PORT = process.env.ISSUER_PORT || 3002

async function start() {
  try {
    await dbConnection.initialize()
    console.log('✅ Database connected')

    app.listen(PORT, () => {
      console.log(`✅ Issuer API listening at http://localhost:${PORT}`)
    })
  } catch (err) {
    console.error('❌ Failed to start issuer:', err)
    process.exit(1)
  }
}

start()
