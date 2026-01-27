import { Request, Response } from 'express'
import { importJWK, SignJWT } from 'jose'
import crypto from 'crypto'
import { dbConnection } from '../../db/index.js'
import { Participant } from '../../db/entities/Participant.js'
import { DidKey } from '../../db/entities/Key.js'
import { Did } from '../../db/entities/Did.js'
import { SchemaValidator } from '../../services/schemaValidator.js'
import { ensureDidRegisteredOnBlockchain } from '../../services/blockchain/registerExistingDid.js'
import { signJwt } from '../../services/jwtSigner.js'

export async function issueVcRoute(req: Request, res: Response): Promise<void> {
  const { type, subjectData, issuerAlias } = req.body

  // Validate input
  if (!type || !subjectData || !issuerAlias) {
    res.status(400).json({ error: 'Missing required fields: type, subjectData, issuerAlias' })
    return
  }

  if (!subjectData.id) {
    res.status(400).json({ error: 'subjectData must include "id" (holder DID)' })
    return
  }
  console.log(type, subjectData, issuerAlias)
  try {
    const participantRepo = dbConnection.getRepository(Participant)
    const keyRepo = dbConnection.getRepository(DidKey)

    // ✅ Find issuer
    const issuer = await participantRepo.findOneBy({ title: issuerAlias, role: 'issuer' })
    if (!issuer) {
      res.status(404).json({ error: `Issuer '${issuerAlias}' not found` })
      return
    }

    // ✅ Find issuer's DID (use proper relation query)
    const didRepo = dbConnection.getRepository(Did)
    const issuerDid = await didRepo.findOne({ 
      where: { participant_id: { id: issuer.id } },
      relations: ['participant_id']
    })
    
    if (!issuerDid) {
      res.status(404).json({ error: 'Issuer DID not found. Please create a DID for the issuer first.' })
      return
    }

    if (issuerDid.status !== 'active') {
      res.status(400).json({ 
        error: 'Issuer DID is not active',
        did: issuerDid.value,
        status: issuerDid.status
      })
      return
    }

    // ✅ Ensure issuer DID is registered on blockchain before issuing VC
    try {
      await ensureDidRegisteredOnBlockchain(issuerDid.value)
      console.log(`✅ Issuer DID registered on blockchain: ${issuerDid.value}`)
    } catch (err) {
      console.error('Failed to ensure issuer DID registered on blockchain:', err)
      res.status(500).json({ 
        error: 'Failed to register issuer DID on blockchain',
        details: err instanceof Error ? err.message : String(err)
      })
      return
    }

    const issuerKey = await keyRepo.findOneBy({ did: issuerDid.value })
    if (!issuerKey) {
      res.status(404).json({ error: 'Issuer key not found' })
      return
    }

    // ✅ Log for debugging
    console.log(`📝 Issuer DID: ${issuerDid.value}`)
    console.log(`📝 Subject DID (holder): ${subjectData.id}`)

    // ✅ STEP 1: VALIDATE AGAINST SCHEMA
    console.log(`📋 Validating credential against schema: ${type}`)
    const validationResult = await SchemaValidator.validateCredential(
      type,
      { credentialSubject: subjectData }
    )

    if (!validationResult.valid) {
      const errorMessages = SchemaValidator.formatValidationErrors(validationResult.errors)
      console.error('❌ Schema validation failed:', errorMessages)
      res.status(400).json({
        error: 'Credential data does not match schema',
        validationErrors: errorMessages,
        schemaUrl: SchemaValidator.getSchemaUrl(type)
      })
      return
    }

    // ✅ STEP 2: BUILD CREDENTIAL PAYLOAD
    const schemaUrl = SchemaValidator.getSchemaUrl(type)
    const now = Math.floor(Date.now() / 1000)

    const credentialPayload = {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      'type': ['VerifiableCredential', type],
      'credentialSchema': {
        'id': schemaUrl,
        'type': 'JsonSchemaValidator2018'
      },
      'credentialSubject': subjectData
    }

    // ✅ STEP 3: BUILD JWT PAYLOAD
    const jwtPayload = {
      iss: issuerDid.value,
      sub: subjectData.id,
      nbf: now,
      iat: now,
      exp: now + (365 * 24 * 60 * 60),  // 1 year
      jti: crypto.randomUUID(),
      vc: credentialPayload
    }

    // ✅ STEP 4: SIGN WITH ISSUER'S KEY (prefer KMS-backed key)
    console.log(`🔐 Signing credential with key from issuer: ${issuerAlias}`)
    
    const jwtHeader = {
      alg: 'ES256',
      typ: 'JWT',
      kid: `${issuerDid.value}#key-1`,
    }

    let jwt: string
    if (issuerKey.key_ref) {
      jwt = await signJwt(jwtPayload, jwtHeader, issuerKey.key_ref)
    } else if (issuerKey.private_jwk) {
      // Legacy fallback for existing keys stored as JWK
      const privateJwk = JSON.parse(issuerKey.private_jwk)
      const privateKey = await importJWK(privateJwk, 'ES256')
      jwt = await new SignJWT(jwtPayload)
        .setProtectedHeader(jwtHeader)
        .sign(privateKey)
    } else {
      res.status(500).json({ error: 'Issuer key not available for signing' })
      return
    }

    console.log(`✅ Credential issued successfully with schema validation`)

    // ✅ RETURN JWT
    res.status(201).json({
      verifiableCredential: jwt,
      message: '✅ Credential issued with W3C schema validation',
      schemaValidated: true,
      schemaUrl,
      type,
      issuer: issuerDid.value,
      holder: subjectData.id
    })

  } catch (err) {
    console.error('❌ Error issuing credential:', err)
    res.status(500).json({ error: 'Failed to issue credential', details: String(err) })
  }
}
