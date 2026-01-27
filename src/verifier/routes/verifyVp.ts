import { dbConnection } from '../../db/index.js'
import { PresentationChallenge } from '../../db/entities/PresentationChallenge.js'
import { Request, Response } from 'express'
import { agent } from '../../agent/index.js'
import { SchemaValidator } from '../../services/schemaValidator.js'
import { decodeJwt } from 'jose'

export async function verifyPresentationRoute(req: Request, res: Response): Promise<void> {
  const { verifiablePresentation, challenge, domain } = req.body

  if (!verifiablePresentation || !challenge || !domain) {
    res.status(400).json({ error: 'Missing verifiablePresentation, challenge, or domain' })
    return
  }

  try {
    console.log('🔍 Verifying presentation...')

    // STEP 1: Validate challenge exists and is unused
    const challengeRepo = dbConnection.getRepository(PresentationChallenge)
    const challengeRecord = await challengeRepo.findOne({
      where: { challenge, domain }
    })

    if (!challengeRecord) {
      console.warn('⚠️  Invalid challenge - not issued by verifier')
      res.status(401).json({
        error: 'Invalid challenge - not issued by this verifier',
        verified: false
      })
      return
    }

    if (challengeRecord.used) {
      console.warn('⚠️  Replay attack detected - challenge already used')
      res.status(401).json({
        error: 'Challenge already used - replay attack detected',
        verified: false
      })
      return
    }

    if (new Date() > challengeRecord.expires_at) {
      console.warn('⚠️  Challenge expired')
      res.status(401).json({
        error: 'Challenge expired',
        verified: false
      })
      return
    }

    // STEP 2: Verify VP signature cryptographically
    console.log('✅ Challenge valid, verifying VP signature...')

    // DEBUG: Decode and inspect the VP
    const vpPayload2: any = decodeJwt(verifiablePresentation)
    console.log('VP Holder DID:', vpPayload2.holder)
    console.log('VP Issuer:', vpPayload2.iss)

    // Try to resolve holder DID manually (for debugging)
    try {
      const { getDidResolver } = await import('../../resolver/didResolver.js')
      // Use sideos method (or recitals, both work since they share the same resolver logic)
      const resolver = getDidResolver()['sideos'] || getDidResolver()['recitals']
      if (resolver) {
        const didDoc = await resolver(vpPayload2.holder)
        console.log('✅ Holder DID resolved:', didDoc)
      }
    } catch (e) {
      console.error('❌ Failed to resolve holder DID:', e)
    }
   

    const result = await agent.verifyPresentation({
      presentation: verifiablePresentation,
      challenge,
      domain
    })

    if (!result.verified) {
      console.error('❌ VP signature verification failed')
      res.status(401).json({
        error: 'Presentation verification failed',
        verified: false
      })
      return
    }

    // STEP 3: Validate embedded VCs against their schemas
    console.log('📋 Validating embedded credentials against schemas...')
    const vpPayload: any = decodeJwt(verifiablePresentation)
    const vcs = vpPayload.vp?.verifiableCredential || []

    for (const vcJwt of vcs) {
      const vcPayload: any = decodeJwt(vcJwt)

      if (vcPayload.vc?.credentialSchema) {
        const schemaId = vcPayload.vc.credentialSchema.id
        const credentialType = schemaId.split('/').slice(-2)[0]

        console.log(`🔐 Validating ${credentialType} against schema...`)
        const schemaValidation = await SchemaValidator.validateCredential(
          credentialType,
          { credentialSubject: vcPayload.vc.credentialSubject }
        )

        if (!schemaValidation.valid) {
          const errorMessages = SchemaValidator.formatValidationErrors(
            schemaValidation.errors
          )
          console.error('❌ Schema validation failed:', errorMessages)
          res.status(400).json({
            error: 'Credential does not match its declared schema',
            verified: false,
            credentialType,
            schemaErrors: errorMessages,
            schemaUrl: schemaId
          })
          return
        }

        console.log(`✅ Schema validation passed for ${credentialType}`)
      }
    }

    // STEP 4: Mark challenge as used (one-time use)
    challengeRecord.used = true
    await challengeRepo.save(challengeRecord)

    console.log('✅ VP verified successfully with schema validation')

    res.status(200).json({
      message: '✅ Verifiable Presentation is valid',
      result: {
        ...result,
        verified: true,
        schemaValidated: true,
        challengeUsed: true
      }
    })

  } catch (err) {
    console.error('❌ Error verifying VP:', err)
    res.status(500).json({
      error: 'Verification failed',
      verified: false
    })
  }
}
