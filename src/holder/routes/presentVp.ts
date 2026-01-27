import { Request, Response } from 'express'
import crypto from 'crypto'
import { dbConnection } from '../../db/index.js'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential.js'
import { Participant }  from '../../db/entities/Participant.js'
import { DidKey } from '../../db/entities/Key.js' 
import { Did } from '../../db/entities/Did.js'  
import { In } from 'typeorm'
import { SignJWT, importJWK } from 'jose'
import { ensureDidRegisteredOnBlockchain } from '../../services/blockchain/registerExistingDid.js'
import { signJwt } from '../../services/jwtSigner.js'

export async function presentVcRoute(req: Request, res: Response): Promise<void> {
  try {
    const { challenge, domain, vcIds } = req.body

    // Validate input
    if (!challenge || !domain || !Array.isArray(vcIds)) {
      res.status(400).json({
        error: 'Request must include challenge, domain, and vcIds (array)'
      })
      return
    }

    // Lookup holder DID
    const participantRepo = dbConnection.getRepository(Participant)
    const holder = await participantRepo.findOneBy({ role: 'holder' })
    if (!holder) {
      res.status(500).json({ error: 'Holder not found' })
      return
    }

    // Load holder's private key
    const keyRepo = dbConnection.getRepository(DidKey)  
    const didRepo = dbConnection.getRepository(Did)  
    const did = await didRepo.findOneBy({ participant_id: holder!.id })
    if (!did) {
      res.status(500).json({ error: 'Holder DID not found' })
      return
    }

    // ✅ Ensure DID is registered on blockchain before creating VP
    // This is critical for verification to work
    try {
      await ensureDidRegisteredOnBlockchain(did.value)
    } catch (err) {
      console.error('Failed to ensure DID registered on blockchain:', err)
      res.status(500).json({ 
        error: 'Failed to register DID on blockchain. Please ensure the DID is properly registered.',
        details: err instanceof Error ? err.message : String(err)
      })
      return
    }

    const keyRecord = await keyRepo.findOneBy({ did: did.value })
    if (!keyRecord) {
      res.status(500).json({ error: 'Holder private key not found' })
      return
    }

    // Fetch exactly the selected VCs
    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const selectedVcs = await vcRepo.findBy({ id: In(vcIds) })
    if (selectedVcs.length !== vcIds.length) {
      res.status(404).json({ error: 'One or more requested VCs not found' })
      return
    }

    // Ensure each VC belongs to the holder
    const invalid = selectedVcs.find(vc => vc.subject !== did.value)
    if (invalid) {
      res.status(403).json({ error: 'Cannot present VCs not owned by this holder' })
      return
    }
    
    const now = Math.floor(Date.now() / 1000)
    const vpPayload = {
      holder: did.value,
      vp: {
        '@context': ['https://www.w3.org/2018/credentials/v1'],
        type: 'VerifiablePresentation',
        verifiableCredential: selectedVcs.map(vc => vc.jwt),
      },
      nonce: challenge,
      iss: did.value,
      aud: domain,
      iat: now,
      exp: now + 5 * 60,
      jti: crypto.randomUUID(),
    }

    const vpHeader = {
      alg: 'ES256',
      typ: 'JWT',
      kid: `${did.value}#key-1`,
    }

    let vpJwt: string
    if (keyRecord.key_ref) {
      vpJwt = await signJwt(vpPayload, vpHeader, keyRecord.key_ref)
    } else if (keyRecord.private_jwk) {
      // Legacy fallback for existing keys stored as JWK
      const holderPrivateJwk = JSON.parse(keyRecord.private_jwk)
      const signingKey = await importJWK(holderPrivateJwk, 'ES256')
      vpJwt = await new SignJWT(vpPayload)
        .setProtectedHeader(vpHeader)
        .sign(signingKey)
    } else {
      res.status(500).json({ error: 'Holder key not available for signing' })
      return
    }


    // Return the presentation
    res.status(200).json({ verifiablePresentation: vpJwt })
  } catch (err) {
    console.error('Error presenting VCs:', err)
    res.status(500).json({ error: 'Internal error during VP creation' })
  }
}
