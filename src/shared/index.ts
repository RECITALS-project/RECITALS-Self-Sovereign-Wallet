// src/shared/index.ts
import express from 'express'
import { dbConnection } from '../db/index.js'
import { createParticipant, getParticipant, getAllParticipants,
        updateParticipant, deleteParticipant } from './routes/participantRoutes.js'
import { createDid, getDid, getAllDids, resolveDid, updateDid, deleteDid } from './routes/didRoutes.js'
import { createDidDocument, getDidDocument, getAllDidDocuments,
        updateDidDocument, deleteDidDocument } from './routes/didDocumentRoutes.js'
import { createDidDidDocument, getAllDidDidDocuments, getDidDidDocument,
          updateDidDidDocument, deleteDidDidDocument } from './routes/didDidDocumentRoutes.js'  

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
app.get('/dids/resolve/:id', resolveDid)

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
