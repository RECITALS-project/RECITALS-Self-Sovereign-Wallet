import { Did } from '../../db/entities/Did.js'
import { dbConnection } from '../../db/index.js'
import { Request, Response } from "express"
import { Participant } from '../../db/entities/Participant.js'
import { spawn } from 'child_process';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { generateKeyPair, exportJWK, importPKCS8 } from 'jose'
import { Key } from "../../db/entities/Key.js";
import { generateSideosDid } from '../../../didMethods/sideos.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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
    const existingDid = await didRepo.findOne({
      where: { participant_id: { id: participant.id } },
    });
    console.log('Existing DID for participant:', existingDid);
    if ((existingDid) && (existingDid.status === 'active')) {
      res.status(400).json({ error: `Participant with title ${req.body.participantTitle} already has a DID.` })
      return
    }

    const { didValue, publicPEM, privatePEM } = await generateSideosDid();
    
    // Convert PEM private key to JWK format for jose compatibility
    // Use extractable: true to allow exporting as JWK
    const privateKey = await importPKCS8(privatePEM, 'ES256', { extractable: true })
    const privateJwk = await exportJWK(privateKey)
    privateJwk.alg = 'ES256'
    privateJwk.use = 'sig'
    privateJwk.kid = 'key-1'
    
    const keyRepo = dbConnection.getRepository(Key)
    const key = new Key()
    key.did = didValue
    key.private_jwk = JSON.stringify(privateJwk)

    const did = new Did()
    did.value = didValue
    did.participant_id = participant;
    did.status = 'active';

    await didRepo.save(did)
    await keyRepo.save(key)

    res.status(201).json(did)
  } catch (err) {
    console.error('Failed to create did:', err)
    res.status(500).json({ error: 'Failed to create did' })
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

    const didRepo = dbConnection.getRepository(Did)

    // Load related DidDidDocument entries and their DidDocument records
    const did = await didRepo.findOne({
      where: { id: parseInt(didValue) },
      relations: ['dids', 'dids.didDocuments'],
    });


    if (!did) {
      res.status(404).json({ error: `DID ${didValue} not found.` })
      return
    }

    // Build resolved DID Document by applying any linked DidDocument records (off-chain updates).
    // We sort the join entries by creation time to apply older documents first, newer ones override.
    const joins = Array.isArray(did.dids) ? did.dids.slice() : []
    joins.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

    const resolved: any = {
      '@context': 'https://www.w3.org/ns/did/v1',
      id: did.value,
    }

    for (const j of joins) {
      const doc = j && j.didDocuments ? j.didDocuments : null
      if (!doc) continue

      // Copy known DID Document fields from stored DidDocument JSON columns into the resolved document.
      // Later entries overwrite earlier values (to model off-chain updates applied in time order).
      const fields = [
        'alsoKnownAs',
        'controller',
        'verificationMethod',
        'authentication',
        'assertionMethod',
        'keyAgreement',
        'capabilityInvocation',
        'capabilityDelegation',
        'service',
      ]

      for (const f of fields) {
        if (doc[f] !== undefined && doc[f] !== null) {
          resolved[f] = doc[f]
        }
      }
    }

    res.status(200).json(resolved)
  } catch (err) {
    console.error('Failed to resolve DID:', err)
    res.status(500).json({ error: 'Failed to resolve DID' })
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

