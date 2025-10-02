import { Request, Response } from 'express'
import axios from 'axios'
import { dbConnection } from '../../db'
import { Identity } from '../../db/entities/Participant'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential'

export async function requestVcRoute(req: Request, res: Response): Promise<void> {
  const { type, subjectData, issuerAlias } = req.body

  if (!type || !subjectData || !issuerAlias) {
    res.status(400).json({ error: 'Missing type, subjectData, or issuerAlias' })
    return
  }

  try {
    const identityRepo = dbConnection.getRepository(Identity)

    const holder = await identityRepo.findOneBy({ role: 'holder' })
    if (!holder) {
      res.status(404).json({ error: 'Holder DID not found' })
      return
    }

    subjectData.id = holder.did;

    // Call the issuer to issue the VC
    const issuerResponse = await axios.post('http://localhost:3002/issue-vc', {
      type,
      subjectData,
      issuerAlias,
    })

    const vcJwt = issuerResponse.data.verifiableCredential

    // Extract issuer DID from JWT for storage
    const payload = JSON.parse(
      Buffer.from(vcJwt.split('.')[1], 'base64url').toString()
    );

    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const record = vcRepo.create({
      type,
      issuer: payload.iss,
      subject: holder.did,
      jwt: vcJwt,
    })

    await vcRepo.save(record)

    res.status(201).json({ verifiableCredential: vcJwt })
  } catch (err) {
    console.error('Error requesting VC:', err)
    res.status(500).json({ error: 'Failed to request VC from issuer' })
  }
}
