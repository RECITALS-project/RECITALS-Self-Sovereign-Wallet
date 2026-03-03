// src/shared/index.ts
import express from 'express'
import { initializeDatabases } from '../db/initialize.js'
import { createParticipant, getParticipant, getAllParticipants,
        updateParticipant, deleteParticipant } from './routes/participantRoutes.js'
import { createDidRouter } from './routes/didRouter.js'
import { createDidDocument, getDidDocument, getAllDidDocuments,
        updateDidDocument, deleteDidDocument } from './routes/didDocumentRoutes.js'
import { createDidDidDocument, getAllDidDidDocuments, getDidDidDocument,
          updateDidDidDocument, deleteDidDidDocument } from './routes/didDidDocumentRoutes.js'  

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

app.post('/did-documents', createDidDocument)
app.get('/did-documents/:id', getDidDocument)
app.get('/did-documents', getAllDidDocuments)
app.patch('/did-documents/:id', updateDidDocument)
app.delete('/did-documents/:id', deleteDidDocument)

app.post('/did-did-documents', createDidDidDocument)
app.get('/did-did-documents/:id', getDidDidDocument)
app.get('/did-did-documents', getAllDidDidDocuments)
app.patch('/did-did-documents/:id', updateDidDidDocument)
app.delete('/did-did-documents/:id', deleteDidDidDocument)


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
