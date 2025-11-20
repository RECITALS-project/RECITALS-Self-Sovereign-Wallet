import express from 'express'
import { dbConnection } from '../db'
import { issueVcRoute } from './routes/issueVc'
import { createDid } from './routes/createDid'

const app = express()
app.use(express.json())

// Routes
app.post('/create-did', createDid)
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
