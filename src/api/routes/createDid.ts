import { Request, Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import axios from 'axios'
import { generateKeyPairJwk } from '../../services/keyGenerator'
import { dbConnection } from '../../db/index'
import { Identity } from '../../db/entities/Identity'
import { Key } from '../../db/entities/Key'

export async function createDid(req: Request, res: Response): Promise<void> {
  try {
    const alias = req.body.alias || 'default'
    const role = 'holder'

    const uuid = uuidv4()
    const did = `did:recitals:${uuid}`

    const { publicJwk, privateJwk } = await generateKeyPairJwk()

    // Register public key in simulated registry
    await axios.post('http://localhost:3000/register-did', {
      did,
      publicKeyJwk: publicJwk,
    })

    // Save identity
    const identityRepo = dbConnection.getRepository(Identity)
    const newIdentity = identityRepo.create({
      did,
      alias: alias,
      role,
    })
    await identityRepo.save(newIdentity)

    // Save private key
    const keyRepo = dbConnection.getRepository(Key)
    const newKey = keyRepo.create({
      did,
      private_jwk: JSON.stringify(privateJwk),
    })
    await keyRepo.save(newKey)

    res.status(201).json({ did, publicJwk })
  } catch (err) {
    console.error('❌ Failed to create DID:', err)
    res.status(500).json({ error: 'Failed to create DID' })
  }
}
