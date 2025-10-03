// NOT IMPLEMENT YET
// import axios from "axios"
// import { Participant } from "../../db/entities/Participant"
// import { dbConnection } from "../../db"

// export async function createDid(req: Request, res: Response): Promise<void> {
//   try {
//     const role = 'holder'

//     const requestBody = {
//       did: 'did:test:21312312',
//       participant_id: 999
//     }

//     const { publicJwk, privateJwk } = await generateKeyPairJwk()

//     // Register public key in simulated registry
//     await axios.post('http://localhost:3000/register-did', {
//       did,
//       publicKeyJwk: publicJwk,
//     })

//     // Save identity
//     const identityRepo = dbConnection.getRepository(Participant)
//     const newIdentity = identityRepo.create({
//       did,
//       alias: alias,
//       role,
//     })
//     await identityRepo.save(newIdentity)

//     // Save private key
//     const keyRepo = dbConnection.getRepository(Key)
//     const newKey = keyRepo.create({
//       did,
//       private_jwk: JSON.stringify(privateJwk),
//     })
//     await keyRepo.save(newKey)

//     res.status(201).json({ did, publicJwk })
//   } catch (err) {
//     console.error('❌ Failed to create DID:', err)
//     res.status(500).json({ error: 'Failed to create DID' })
//   }
// }