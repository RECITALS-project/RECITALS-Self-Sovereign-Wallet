// import { Request, Response } from 'express'
// import { v4 as uuidv4 } from 'uuid'
// import axios from 'axios'
// import { generateKeyPairJwk } from '../../services/keyGenerator'
// import { dbConnection } from '../../db'
// import { Identity } from '../../db/entities/Participant'
// import { Key } from '../../db/entities/Key'

// export async function createDid(req: Request, res: Response): Promise<void> {
//   try {
//     const alias = req.body.alias || 'default'
//     const role = req.body.role || 'issuer'

//     const uuid = uuidv4()
//     const did = `did:recitals:${uuid}`

//     const { publicJwk, privateJwk } = await generateKeyPairJwk()

//     // ✅ ONLY Register with our DID Registry (port 3000)
//     // Don't try to register with Veramo - custom DIDs are handled by our resolver
//     await axios.post('http://localhost:3000/register-did', {
//       did,
//       publicKeyJwk: publicJwk
//     })

//     console.log(`✅ DID registered with custom registry: ${did}`)

//     // Save identity
//     const identityRepo = dbConnection.getRepository(Identity)
//     const newIdentity = identityRepo.create({
//       did,
//       alias,
//       role
//     })

//     await identityRepo.save(newIdentity)

//     // Save private key
//     const keyRepo = dbConnection.getRepository(Key)
//     const newKey = keyRepo.create({
//       did,
//       private_jwk: JSON.stringify(privateJwk)
//     })

//     await keyRepo.save(newKey)

//     res.status(201).json({
//       did,
//       alias,
//       role,
//       publicJwk,
//       message: `✅ DID created successfully`
//     })

//   } catch (err) {
//     console.error('❌ Error creating DID:', err)
//     res.status(500).json({ error: 'Could not create DID' })
//   }
// }
