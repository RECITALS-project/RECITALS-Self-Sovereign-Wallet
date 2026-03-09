import { Request, Response } from 'express'
import { dbConnection } from '../../db/index.js'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential.js'
import { Participant }  from '../../db/entities/Participant.js'
import { Did } from '../../db/entities/Did.js'
import { ensureDidRegisteredOnBlockchain } from '../../services/blockchain/registerExistingDid.js'

export async function requestVcRoute(req: Request, res: Response): Promise<void> {
  const { type, subjectData, issuerAlias } = req.body

  if (!type || !subjectData || !issuerAlias) {
    res.status(400).json({ error: 'Missing type, subjectData, or issuerAlias' })
    return
  }

  try {
    const participantRepo = dbConnection.getRepository(Participant)
    const didRepo = dbConnection.getRepository(Did)

    // ✅ Get holder (there should only be one holder)
    const holder = await participantRepo.findOneBy({ role: 'holder' })
    if (!holder) {
      res.status(404).json({ error: 'Holder not found. Please ensure a holder participant exists.' })
      return
    }

    // ✅ Get holder's DID (automatic - holder should only have one DID)
    const did = await didRepo.findOne({ 
      where: { participant_id: { id: holder.id } },
      relations: ['participant_id']
    })
    
    if (!did) {
      res.status(404).json({ 
        error: 'Holder DID not found. Please create a DID for the holder first.',
        hint: 'Use POST /dids with participantTitle matching the holder'
      })
      return
    }

    if (did.status !== 'active') {
      res.status(400).json({ 
        error: 'Holder DID is not active',
        did: did.value,
        status: did.status
      })
      return
    }

    // ✅ ALWAYS use the holder's DID - ignore any id in subjectData
    // The holder's DID is automatically determined, not provided by the user
    const holderDid = did.value
    
    // ✅ Ensure DID is registered on blockchain before requesting VC
    // This ensures the VC can be verified later
    try {
      await ensureDidRegisteredOnBlockchain(holderDid)
      console.log(`✅ Holder DID registered on blockchain: ${holderDid}`)
    } catch (err) {
      console.error('Failed to ensure DID registered on blockchain:', err)
      res.status(500).json({ 
        error: 'Failed to register holder DID on blockchain',
        details: err instanceof Error ? err.message : String(err)
      })
      return
    }

    // Override any id in subjectData with the holder's DID
    subjectData.id = holderDid
    console.log(`✅ Using holder DID automatically: ${holderDid}`)

    // Call the issuer (use ISSUER_URL in Docker e.g. http://issuer:3002, else localhost)
    const issuerBaseUrl = process.env.ISSUER_URL || 'http://localhost:3002'
    const issuerResponse = await fetch(`${issuerBaseUrl.replace(/\/$/, '')}/issue-vc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type,
        subjectData,
        issuerAlias
      })
    })

    if (!issuerResponse.ok) {
      throw new Error(`Issuer responded with ${issuerResponse.status}`)
    }

    const issuerData = await issuerResponse.json()
    const vcJwt = issuerData.verifiableCredential

    // Extract issuer DID from JWT for storage
    const payload = JSON.parse(
      Buffer.from(vcJwt.split('.')[1], 'base64url').toString()
    );

    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const record = vcRepo.create({
      type,
      issuer: payload.iss,
      subject: holderDid, // Use the holder DID we determined above
      jwt: vcJwt,
    })

    await vcRepo.save(record)

    res.status(201).json({ verifiableCredential: vcJwt })
  } catch (err) {
    console.error('Error requesting VC:', err)
    res.status(500).json({ error: 'Failed to request VC from issuer' })
  }
}
