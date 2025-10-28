import { Request, Response } from 'express'
import { randomBytes } from 'crypto'
import fs from 'fs'
import crypto from 'crypto'  // Add this import for randomUUID
import path from 'path'
import { ChallengeService } from '../services/challengeService'

export async function requestPresentationRoute(req: Request, res: Response): Promise<void> {
  try {
    const { policyName } = req.body
    
    if (!policyName) {
      res.status(400).json({ error: 'policyName is required' })
      return
    }

    // Load policies and trust anchors
    const policiesPath = path.join(__dirname, '../config/policies.json')
    const anchorsPath = path.join(__dirname, '../config/trust-anchors.json')
    const policies = JSON.parse(fs.readFileSync(policiesPath, 'utf8'))
    const trustAnchors = JSON.parse(fs.readFileSync(anchorsPath, 'utf8'))
    
    const policy = policies.policies[policyName]
    if (!policy) {
      res.status(404).json({ error: `Policy '${policyName}' not found` })
      return
    }

    // ============================================================
    // GENERATE CHALLENGE, DOMAIN, AND REQUEST ID
    // ============================================================
    const challenge = randomBytes(32).toString('hex')  // Changed from 16 to 32 bytes
    const domain = 'verifier.recitals.local'
    const requestId = crypto.randomUUID() 

    // Expand issuer anchors to actual DIDs
    const expandedQuery = JSON.parse(JSON.stringify(policy.query)) // deep clone
    
    // Check if trust issuer is valid and present in trust-anchors.json
    // Replace issuerAnchor with actual DID from trust anchors
    for (const queryItem of expandedQuery) {
      if (queryItem.credentialQuery) {
        for (const credQuery of queryItem.credentialQuery) {
          if (credQuery.trustedIssuer) {
            for (const trustedIssuer of credQuery.trustedIssuer) {
              if (trustedIssuer.issuerAnchor) {
                const anchor = trustAnchors.anchors[trustedIssuer.issuerAnchor]
                if (!anchor) {
                  res.status(500).json({ 
                    error: `Trust anchor '${trustedIssuer.issuerAnchor}' not found` 
                  })
                  return
                }
                if (anchor.revoked) {
                  res.status(403).json({ 
                    error: `Trust anchor '${trustedIssuer.issuerAnchor}' has been revoked` 
                  })
                  return
                }
                // Replace anchor reference with actual DID
                trustedIssuer.issuer = anchor.did
                delete trustedIssuer.issuerAnchor
              }
            }
          }
        }
      }
    }

    // Save challenge using ChallengeService
    try {
      await ChallengeService.createChallenge(
        requestId,
        challenge,
        domain,
        policyName,
        expandedQuery,
        10  // expiration minutes
      )
      console.log('✅ Challenge saved to database:', challenge)
    } catch (dbError) {
      console.error('❌ Failed to save challenge:', dbError)
      res.status(500).json({ error: 'Failed to save challenge to database' })
      return
    }

    // Return W3C compliant VP Request format
    res.status(200).json({
      requestId,
      query: expandedQuery,
      challenge,
      domain
    })
    
  } catch (err) {
    console.error('Failed to generate presentation request:', err)
    res.status(500).json({ error: 'Could not create presentation request' })
  }
}
