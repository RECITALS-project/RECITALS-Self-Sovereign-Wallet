import { Request, Response } from 'express'
import { dbConnection } from '../../db/index.js'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential.js'
import { Participant }  from '../../db/entities/Participant.js'
import { Did } from '../../db/entities/Did.js'

export async function requestVcRoute(req: Request, res: Response): Promise<void> {
  const { type, subjectData, issuerAlias } = req.body

  if (!type || !subjectData || !issuerAlias) {
    res.status(400).json({ error: 'Missing type, subjectData, or issuerAlias' })
    return
  }

  try {
    const participantRepo = dbConnection.getRepository(Participant)

    const holder = await participantRepo.findOneBy({ role: 'holder' })
    if (!holder) {
      res.status(404).json({ error: 'Holder DID not found' })
      return
    }
    const did = await dbConnection.getRepository(Did).findOneBy({ participant_id: holder.id })
    subjectData.id = did!.value;

    // Call the issuer to issue the VC
    const issuerResponse = await fetch('http://localhost:3002/issue-vc', {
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
      subject: did!.value,
      jwt: vcJwt,
    })

    await vcRepo.save(record)

    res.status(201).json({ verifiableCredential: vcJwt })
  } catch (err) {
    console.error('Error requesting VC:', err)
    res.status(500).json({ error: 'Failed to request VC from issuer' })
  }
}
