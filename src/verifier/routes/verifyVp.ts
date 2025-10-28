import { dbConnection } from '../../db'
import { PresentationChallenge } from '../../db/entities/PresentationChallenge'
import { LessThan } from 'typeorm'
import { Request, Response } from 'express'
import {agent} from '../../agent/index'

export async function verifyPresentationRoute(req: Request, res: Response): Promise<void> {
  const { verifiablePresentation, challenge, domain } = req.body

  if (!verifiablePresentation || !challenge || !domain) {
    res.status(400).json({ error: 'Missing verifiablePresentation, challenge, or domain' })
    return
  }

  try {
    // CRITICAL FIX: Validate challenge exists and is unused
    const challengeRepo = dbConnection.getRepository(PresentationChallenge)
    const challengeRecord = await challengeRepo.findOne({
      where: { challenge, domain }
    })

    if (!challengeRecord) {
      res.status(401).json({ 
        error: 'Invalid challenge - not issued by this verifier',
        verified: false 
      })
      return
    }

    if (challengeRecord.used) {
      res.status(401).json({ 
        error: 'Challenge already used - replay attack detected',
        verified: false 
      })
      return
    }

    if (new Date() > challengeRecord.expires_at) {
      res.status(401).json({ 
        error: 'Challenge expired',
        verified: false 
      })
      return
    }

    // Perform cryptographic verification
    const result = await agent.verifyPresentation({
      presentation: verifiablePresentation,
      challenge,
      domain,
      proofFormat: 'jwt'
    })

    if (result.verified) {
      // CRITICAL: Mark challenge as used ONLY after successful verification
      challengeRecord.used = true
      await challengeRepo.save(challengeRecord)

      res.status(200).json({
        message: '✅ Verifiable Presentation is valid',
        result
      })
    } else {
      res.status(400).json({
        error: '❌ Verifiable Presentation verification failed',
        result
      })
    }
  } catch (err) {
    console.error('❌ Error verifying VP:', err)
    res.status(500).json({ error: 'Internal error during VP verification' })
  }
}
