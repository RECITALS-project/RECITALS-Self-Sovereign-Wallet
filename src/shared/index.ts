// src/shared/index.ts
import express from 'express'
import { initializeDatabases } from '../db/initialize.js'
import { createParticipant, getParticipant, getAllParticipants,
        updateParticipant, deleteParticipant } from './routes/participantRoutes.js'
import { createDidRouter } from './routes/didRouter.js'

const app = express()
const PORT = process.env.PORT || 3000
app.use(express.json())


app.post('/participants', createParticipant)
app.get('/participants/:id', getParticipant)
app.get('/participants', getAllParticipants)
app.patch('/participants/:id', updateParticipant)
app.delete('/participants/:id', deleteParticipant)


// Use shared DID router
app.use(createDidRouter())


// Initialize databases and start server
async function startServer() {
  try {
    await initializeDatabases({
      initializeBlockchain: true,
      runBlockchainMigrations: true,
    })

    // Start the server
    app.listen(PORT, () => {
      console.log(`✅ Wallet API listening at http://localhost:${PORT}`)
    })
  } catch (err) {
    console.error('❌ Failed to start server', err)
    process.exit(1)
  }
}

startServer()
