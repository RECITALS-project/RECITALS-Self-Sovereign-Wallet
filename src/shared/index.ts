// src/shared/index.ts
import express from 'express'
import { dbConnection } from '../db/index.js'
import { createParticipant, getParticipant, getAllParticipants,
        updateParticipant, deleteParticipant } from './routes/participantRoutes.js'
import { createDid, getDid, getAllDids, updateDid, deleteDid } from './routes/didRoutes.js'

const app = express()
const PORT = 3000
app.use(express.json())

app.post('/participants', createParticipant)
app.get('/participants/:id', getParticipant)
app.get('/participants', getAllParticipants)
app.patch('/participants/:id', updateParticipant)
app.delete('/participants/:id', deleteParticipant)

app.post('/dids', createDid)
app.get('/dids/:id', getDid)
app.get('/dids', getAllDids)
app.patch('/dids/:id', updateDid)
app.delete('/dids/:id', deleteDid)

//Start the verifier server
dbConnection.initialize()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`✅ Wallet API listening at http://localhost:${PORT}`)
    });
  })
  .catch((err) => {
    console.error('❌ Failed to initialize DB connection', err)
    process.exit(1);
  });
