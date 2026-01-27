import { Did } from '../../db/entities/Did.js'
import { dbConnection } from '../../db/index.js'
import { Request, Response } from "express"
import { Participant } from '../../db/entities/Participant.js'
import { DidKey } from "../../db/entities/Key.js";
import { createSideosDidFromPublicKeyJwk } from '../../../didMethods/sideos.js';
import { blockchainService } from '../../services/blockchain/DatabaseBlockchainService.js';
import { agent } from '../../agent/index.js';
import { p256 } from '@noble/curves/p256'

export async function createDid(req: Request<{ participantTitle: string }>, res: Response): Promise<void> {
  try{
    const participantRepo = dbConnection.getRepository(Participant)
    console.log('Creating DID for participant title:', req.body.participantTitle)
    const participant = await participantRepo.findOneBy({ title: req.body.participantTitle })
    if (!participant) {
      res.status(404).json({ error: `Participant with title ${req.body.participantTitle} not found.` })
      return
    }

    const didRepo = dbConnection.getRepository(Did)
    console.log('Found participant:', participant);
    
    // ✅ Check if participant already has an active DID
    // Use proper relation query to find DIDs for this participant
    const existingDid = await didRepo.findOne({
      where: { participant_id: { id: participant.id } },
      relations: ['participant_id']
    });
    
    console.log('Existing DID for participant:', existingDid);
    
    if (existingDid && existingDid.status === 'active') {
      res.status(400).json({ 
        error: `Participant "${req.body.participantTitle}" already has an active DID.`,
        existingDid: existingDid.value,
        hint: 'Each participant can only have one active DID. Deactivate the existing DID first if you need to create a new one.'
      })
      return
    }

    // Create key inside KMS (private key never leaves the KMS)
    const managedKey = await agent.keyManagerCreate({
      kms: 'local',
      type: 'Secp256r1',
      meta: { algorithms: ['ES256'] },
    })

    // Build public JWK from KMS public key (compressed SEC1 format)
    const publicKeyBytes = p256.ProjectivePoint
      .fromHex(managedKey.publicKeyHex)
      .toRawBytes(false)
    const x = Buffer.from(publicKeyBytes.slice(1, 33)).toString('base64url')
    const y = Buffer.from(publicKeyBytes.slice(33, 65)).toString('base64url')
    const publicJwk = {
      kty: 'EC',
      crv: 'P-256',
      x,
      y,
      alg: 'ES256',
      use: 'sig',
      kid: 'key-1',
    }

    const didValue = await createSideosDidFromPublicKeyJwk(publicJwk)

    // ✅ STEP 1: Register DID on blockchain (public, immutable)
    const controllerId = req.body.controller ? String(req.body.controller) : null
    await blockchainService.registerDid({
      did: didValue,
      controller: controllerId,
    })

    // ✅ STEP 2: Add verification method to blockchain
    await blockchainService.addVerificationMethod({
      did: didValue,
      keyId: 'key-1',
      keyType: 'JsonWebKey2020',
      publicKey: JSON.stringify(publicJwk),
      controller: didValue,
    })

    // ✅ STEP 3: Store key reference and public key only (private key stays in KMS)
    const keyRepo = dbConnection.getRepository(DidKey)
    const key = new DidKey()
    key.did = didValue
    key.key_ref = managedKey.kid
    key.public_jwk = JSON.stringify(publicJwk)
    await keyRepo.save(key)

    // ✅ STEP 4: Store application-level DID record (links to participant)
    const did = new Did()
    did.value = didValue
    did.participant_id = participant;
    did.status = 'active';
    await didRepo.save(did)

    console.log(`✅ DID ${didValue} created and registered on blockchain`)
    res.status(201).json(did)
  } catch (err) {
    console.error('Failed to create did:', err)
    res.status(500).json({ error: 'Failed to create did', details: err instanceof Error ? err.message : String(err) })
  }
}

export async function getDid(req: Request<{ id: number }>, res: Response<Did | { error: string }>): Promise<void> {
  try {
    const didRepo = dbConnection.getRepository(Did);

    if (isNaN(req.params.id)) {
      res.status(400).json({ error: 'Invalid DID ID provided.' });
      return;
    }

    const did = await didRepo.findOne({
      where: { id: Number(req.params.id)},
      relations: ['participant_id']
    });

    if (!did) {
      res.status(404).json({ error: `DID with ID ${req.params.id} not found.` });
      return;
    }

    res.status(200).json(did);
  } catch (error) {
    console.error('Error fetching DID:', error);
    res.status(500).json({ error: 'Failed to fetch DID.' });
  }
}

// NEW: GET by DID value string (for resolver)
// This reads from blockchain (public data) for DID resolution
export async function getDidByValue(req: Request, res: Response): Promise<void> {
  try {
    const didValue = req.params.didValue

    if (!didValue) {
      res.status(400).json({ error: 'No DID provided.' })
      return
    }

    // ✅ Read from blockchain (public data)
    const didRecord = await blockchainService.getDidRecord(didValue)
    if (!didRecord || didRecord.deactivated === 1) {
      res.status(404).json({ error: `DID ${didValue} not found or deactivated.` })
      return
    }

    // Get verification methods from blockchain
    const verificationMethods = await blockchainService.getVerificationMethods(didValue)
    
    if (verificationMethods.length === 0) {
      res.status(404).json({ error: `No active verification methods found for DID ${didValue}.` })
      return
    }

    // Return the first active verification method's public key
    // In a real scenario, you might want to return all verification methods
    const firstMethod = verificationMethods[0]
    const publicKeyJwk = JSON.parse(firstMethod.public_key)

    res.status(200).json({ 
      publicKeyJwk,
      did: didValue,
      controller: didRecord.controller,
      verificationMethods: verificationMethods.map(vm => ({
        id: vm.key_id,
        type: vm.key_type,
        publicKeyJwk: JSON.parse(vm.public_key),
      }))
    })
  } catch (error) {
    console.error('Error fetching DID by value:', error)
    res.status(500).json({ error: 'Failed to fetch DID.' })
  }
}

export async function getAllDids(req: Request, res: Response): Promise <void> {
  try {
    const didRepo = dbConnection.getRepository(Did);
    const dids = await didRepo.find({ relations: ['participant_id']})

    if (!dids) {
      res.status(404).json({ error: `DIDs not found in the database.` });
      return;
    }

    res.status(200).json(dids);
  } catch (err) {
    console.error('Failed to get DIDs.')
  }
}

export async function resolveDid(req: Request, res: Response): Promise<void> {
  try {
    // Accept DID from several common places: route param, query or body
    const didValue =
      (req.params.id ??
       req.query.id ??
       req.body.id ??
       '').toString();
    console.log(`given did: ${didValue}`)
    if (!didValue) {
      res.status(400).json({ error: 'No DID provided' })
      return
    }

    // ✅ Resolve from blockchain (public data)
    const didRecord = await blockchainService.getDidRecord(didValue)
    
    if (!didRecord || didRecord.deactivated === 1) {
      res.status(404).json({ error: `DID ${didValue} not found or deactivated` })
      return
    }

    // Get verification methods from blockchain
    const verificationMethods = await blockchainService.getVerificationMethods(didValue)

    // Build DID Document
    const verificationMethodArray = verificationMethods.map(vm => {
      const publicKeyJwk = JSON.parse(vm.public_key)
      return {
        id: `${didValue}#${vm.key_id}`,
        type: vm.key_type,
        controller: vm.controller || didValue,
        publicKeyJwk,
      }
    })

    const resolved = {
      '@context': 'https://www.w3.org/ns/did/v1',
      id: didValue,
      controller: didRecord.controller || didValue,
      verificationMethod: verificationMethodArray,
      authentication: verificationMethodArray.map(vm => vm.id),
      assertionMethod: verificationMethodArray.map(vm => vm.id),
    }

    res.status(200).json(resolved)
  } catch (err) {
    console.error('Failed to resolve DID:', err)
    res.status(500).json({ error: 'Failed to resolve DID', details: err instanceof Error ? err.message : String(err) })
  }
}


export async function updateDid(req: Request, res: Response): Promise<void> {
  try {
    const didRepo = dbConnection.getRepository(Did);
    const participantRepo = dbConnection.getRepository(Participant);

    const { id } = req.params;
    const { value, participant_id, status } = req.body;
    
    const did = await didRepo.findOne({
      where: { id: Number(id) },
      relations: ['participant_id'], // include relation to modify it if needed
    });
    
    if (!did) {
      res.status(404).json({ error: `DID with ID ${id} not found.` });
      return;
    }

    if (value) {  
      did.value = value;
    }

    if (status) {
      did.status = status;
    }

    if (participant_id) {
      const participant = await participantRepo.findOneBy({ id: Number(participant_id) });
      if (!participant) {
        res.status(400).json({ error: `Participant with ID ${participant_id} not found.` });
        return;
      }
      did.participant_id = participant; // update relation
    }
    
    const updatedDid = await didRepo.save(did);
    res.status(200).json(updatedDid);
  } catch (err) {
    console.error('Failed to update DID:', err);
    res.status(500).json({ error: 'Failed to update DID' });
  }
}

export async function deleteDid(req: Request<{ id: number }>, res: Response<{ message: string } | { error: string }>): Promise<void> {
  try {
    const didRepo = dbConnection.getRepository(Did);

    if (isNaN(req.params.id)) {
      res.status(400).json({ error: 'Invalid DID ID provided.' })
      return
    }

    const did = await didRepo.findOneBy({ id: req.params.id });

    if (!did) {
      res.status(404).json({ error: `DID with ID ${req.params.id} not found.` })
      return
    }
    
    did.status = 'deactivated';
    await didRepo.save(did);

    res.status(204).json()
  } catch (error) {
    console.error('Error deleting DID:', error);
    res.status(500).json({ error: 'Failed to delete DID.' })
  }
}

