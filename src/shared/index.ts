// src/shared/index.ts
import express from 'express'
import { dbConnection } from '../db'
import { createParticipant, getParticipant, getAllParticipants,
        updateParticipant, deleteParticipant } from './routes/participantRoutes'

const app = express()
const PORT = 3000
app.use(express.json())

app.post('/participants', createParticipant)
app.get('/participants/:id', getParticipant)
app.get('/participants', getAllParticipants)
app.patch('/participants/:id', updateParticipant)
app.delete('/participants/:id', deleteParticipant)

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
