import { Request, Response } from 'express'
import { SignJWT } from 'jose'
import crypto from 'crypto'
import { dbConnection } from '../../db'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential'
import { Participant } from '../../db/entities/Participant'
import { In } from 'typeorm'

export async function presentVcRoute(req: Request, res: Response): Promise<void> {
  try {
    const { challenge, domain, vcIds } = req.body

    // Validate input
    if (!challenge || !domain || !Array.isArray(vcIds)) {
      res.status(400).json({
        error: 'Request must include challenge, domain, and vcIds (array)'
      })
    }

    // Lookup holder DID
    const participantRepo = dbConnection.getRepository(Participant)
    const holder = await participantRepo.findOneBy({ role: 'holder' })
    if (!holder) {
      res.status(500).json({ error: 'Holder not found' })
    }

    // Load holder’s private key
    const keyRepo = dbConnection.getRepository(require('../../db/entities/Key').Key)
    const didRepo = dbConnection.getRepository(require('../../db/entities/Did').Did)
    const did = await didRepo.findOneBy({ participant_id: holder!.id })
    const keyRecord = await keyRepo.findOneBy({ did: did!.did })
    if (!keyRecord) {
      res.status(500).json({ error: 'Holder private key not found' })
    }
    const holderPrivateJwk = JSON.parse(keyRecord!.private_jwk)

    // Fetch exactly the selected VCs
    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const selectedVcs = await vcRepo.findBy({ id: In(vcIds) })
    if (selectedVcs.length !== vcIds.length) {
      res.status(404).json({ error: 'One or more requested VCs not found' })
    }

    // Ensure each VC belongs to the holder
    const invalid = selectedVcs.find(vc => vc.subject !== did!.value)
    if (invalid) {
      res.status(403).json({ error: 'Cannot present VCs not owned by this holder' })
    }

    // Build the Verifiable Presentation
    const vpPayload = {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type: 'VerifiablePresentation',
      verifiableCredential: selectedVcs.map(vc => vc.jwt),
      holder: did!.value
    }

    // Sign the VP as a JWT
    const vpJwt = await new SignJWT({
      vp: vpPayload,        // VP in 'vp' claim
      nonce: challenge,     // challenge mapped to 'nonce' (W3C VC-JWT style)
    })
      .setProtectedHeader({
        alg: 'ES256',
        typ: 'JWT',
        kid: `${did!.value}#key-1`
      })
      .setIssuer(did!.value)           // iss = holder DID
      .setAudience(domain)               // aud = domain
      .setIssuedAt()                     // iat = issued at
      .setExpirationTime('5m')           // exp = 5 minutes
      .setJti(crypto.randomUUID())       // jti = unique ID
      .sign(holderPrivateJwk)

    // Return the presentation
    res.status(200).json({ verifiablePresentation: vpJwt })
  } catch (err) {
    console.error('Error presenting VCs:', err)
    res.status(500).json({ error: 'Internal error during VP creation' })
  }
}
