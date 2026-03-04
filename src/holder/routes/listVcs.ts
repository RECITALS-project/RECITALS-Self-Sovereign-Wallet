import { Request, Response } from 'express'
import { dbConnection } from '../../db/index.js'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential.js'
import { decodeJwt } from 'jose'

// Define the VC JWT payload structure
interface VcJwtPayload {
  iss?: string
  sub?: string
  vc?: {
    '@context'?: string | string[]
    type?: string | string[]
    credentialSubject?: any
    issuer?: string
    [key: string]: any
  }
  [key: string]: any
}

export async function listVcsRoute(req: Request, res: Response): Promise<void> {
  try {
    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    let vcs = await vcRepo.find()

    // Optional filtering based on VP request query
    const query = req.body?.query

    if (query && Array.isArray(query)) {
      vcs = vcs.filter(vc => {
        try {
          // Decode the VC JWT to inspect its content
          const decoded = decodeJwt(vc.jwt)
          const payload = decoded as VcJwtPayload
          const vcData = payload.vc

          if (!vcData) return false

          // Check if this VC matches any of the query constraints
          return query.some((queryItem: any) => {
            if (queryItem.type === 'QueryByExample' && queryItem.credentialQuery) {
              return queryItem.credentialQuery.some((credQuery: any) => {
                const example = credQuery.example

                // Check type match
                if (example.type && vcData.type) {
                  const vcTypes = Array.isArray(vcData.type) ? vcData.type : [vcData.type]
                  if (!vcTypes.includes(example.type)) return false
                }

                // Check @context match (optional, can be flexible)
                if (example['@context'] && vcData['@context']) {
                  const vcContexts = Array.isArray(vcData['@context']) ? vcData['@context'] : [vcData['@context']]
                  const exampleContexts = Array.isArray(example['@context']) ? example['@context'] : [example['@context']]

                  // Check if at least one context matches
                  const hasMatchingContext = exampleContexts.some((ctx: string) => vcContexts.includes(ctx))
                  if (!hasMatchingContext) return false
                }

                // Check trusted issuer match
                if (credQuery.trustedIssuer) {
                  const vcIssuer = payload.iss // JWT issuer claim
                  const trustedIssuers = credQuery.trustedIssuer.map((ti: any) => ti.issuer)
                  if (!vcIssuer || !trustedIssuers.includes(vcIssuer)) return false
                }

                return true
              })
            }
            return false
          })
        } catch (err) {
          console.error('Error filtering VC:', err)
          return false
        }
      })
    }

    const result = vcs.map(vc => {
      let vcData = null
      let decoded: any = null
      
      try {
        decoded = decodeJwt(vc.jwt)
        const payload = decoded as VcJwtPayload
        
        // Try to get VC data from the 'vc' claim first (W3C standard)
        if (payload.vc) {
          vcData = payload.vc
        } else {
          // Fallback: if the entire payload IS the VC (some implementations)
          vcData = {
            '@context': payload['@context'] || ['https://www.w3.org/2018/credentials/v1'],
            type: payload.type || ['VerifiableCredential'],
            credentialSubject: payload.credentialSubject || payload,
            issuer: payload.iss
          }
        }
      } catch (err) {
        console.error(`Failed to decode VC JWT for id ${vc.id}:`, err)
        // Return the raw JWT so you can debug
        vcData = { error: 'Failed to decode JWT', jwt: vc.jwt.substring(0, 50) + '...' }
      }

      return {
        id: vc.id,
        type: vc.type,
        issuer: vc.issuer,
        subject: vc.subject,
        created_at: vc.created_at,
        // Include jti (JWT ID) from the VC payload for better tracking
        jti: decoded ? decoded.jti || null : null,
        // Expose the raw VC JWT so the wallet client can build VPs
        jwt: vc.jwt,
        vcData,
      }
    })

    // Format response with pretty printing option
    const response = { 
      credentials: result,
      count: result.length 
    }
    res.status(200).json(response)
  } catch (err) {
    console.error('Failed to list VCs:', err)
    res.status(500).json({ error: 'Failed to list VCs' })
  }
}
