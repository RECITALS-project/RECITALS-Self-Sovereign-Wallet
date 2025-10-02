import { Request, Response } from 'express'
import fs from 'fs'
import path from 'path'
import { agent } from '../../agent'
import { dbConnection } from '../../db'
import { Identity } from '../../db/entities/Participant'
import { Key } from '../../db/entities/Key'
import { SignJWT } from 'jose'
import { v4 as uuidv4 } from 'uuid'

export async function issueVcRoute(req: Request, res: Response): Promise<void> {
  const { type, subjectData, issuerAlias } = req.body

  if (!type || !subjectData || !issuerAlias) {
    res.status(400).json({ error: 'Missing type, subjectData, or issuerAlias' })
    return
  }

  // Defensive: enforce subjectData.id is present
  if (!subjectData.id) {
    res.status(400).json({ error: 'subjectData must include "id" (holder DID)' });
    return;
  }

  try {
    const identityRepo = dbConnection.getRepository(Identity)
    const keyRepo = dbConnection.getRepository(Key)

    const issuer = await identityRepo.findOneBy({ alias: issuerAlias, role: 'issuer' })
    if (!issuer) {
      res.status(404).json({ error: `Issuer alias '${issuerAlias}' not found` })
      return
    }

    const key = await keyRepo.findOneBy({ did: issuer.did })
    if (!key) {
      res.status(500).json({ error: 'Issuer private key not found' })
      return
    }
    
    const privateJwk = JSON.parse(key.private_jwk)

    // Load VC template (mandatory)
    const templatePath = path.join(__dirname, '../credentials', `${type}.json`)
    if (!fs.existsSync(templatePath)) {
      res.status(404).json({ error: `VC template "${type}" not found` })
      return
    }

    const templateContent = fs.readFileSync(templatePath, 'utf-8')
    const baseVc = JSON.parse(templateContent)

    // Compose signed JWT
    const jwt = await new SignJWT({
      sub: subjectData.id,
      nbf: Math.floor(Date.now() / 1000),
      vc: {
        ...baseVc,
        credentialSubject: subjectData,
      },
    })
      .setProtectedHeader({
        alg: 'ES256',
        typ: 'JWT',
        kid: `${issuer.did}#key-1`,
      })
      .setIssuer(issuer.did)
      .setIssuedAt()
      .setExpirationTime('1y')
      .setJti(uuidv4())
      .sign(privateJwk)

    res.status(201).json({ verifiableCredential: jwt })
  } catch (err) {
    console.error('Error issuing VC:', err)
    res.status(500).json({ error: 'Failed to issue Verifiable Credential' })
  }
}
