import { Did } from "../../db/entities/Did"
import { dbConnection } from "../../db"
import { Request, Response } from "express"
import { Participant } from "../../db/entities/Participant"
import { spawn } from 'child_process';
import crypto from 'crypto';
import path from 'path';
import { generateKeyPair, exportJWK } from 'jose'
import { Key } from "../../db/entities/Key";

const scriptPath = path.resolve(__dirname, '../../../keri/create_keri_did.py');
const venvPath = path.resolve(__dirname, '../../../venv/bin/python');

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

    // const didValue = await new Promise<string>((resolve, reject) => {
    //   const python = spawn(venvPath, [`${scriptPath}`]);

    //   let output = '';
    //   python.stdout.on('data', (data) => {
    //     output += data.toString();
    //   });

    //   python.stderr.on('data', (data) => {
    //     console.error('Python error:', data.toString());
    //   });

    //   python.on('close', (code) => {
    //     if (code === 0) {
    //       try {
    //         // Extract the DID from stdout
    //         const match = output.match(/did:keri:[A-Za-z0-9\-_]+/);
    //         if (match) {
    //           resolve(match[0]);
    //         } else {
    //           reject(new Error('Could not find DID in Python output'));
    //         }
    //       } catch (err) {
    //         reject(new Error('Error parsing Python output: ' + err));
    //       }
    //     } else {
    //       reject(new Error(`KERIpy process failed with code ${code}`));
    //     }
    //   });
    // });
    // SIDEOS script is currently not working, due to environment issues.
    // For now, we will mock the DID value.
    const randomValue = crypto.randomBytes(16).toString("hex"); // 32-char hex string
    const didValue = `did:dummy:${randomValue}`;

    const { privateJwk, publicJwk } = await (async () => {
      const keyPair = await crypto.subtle.generateKey(
        {
          name: "ECDSA",
          namedCurve: "P-256",
        },
        true,
        ["sign", "verify"]
      );

      const privateJwk: any = await exportJWK(keyPair.privateKey)
      const publicJwk: any = await exportJWK(keyPair.publicKey)

      privateJwk.alg = "ES256"
      privateJwk.use = "sig"
      privateJwk.kid = "key-1"

      publicJwk.alg = "ES256"
      publicJwk.use = "sig"
      publicJwk.kid = "key-1"

      return { privateJwk, publicJwk }
    })()
    // 3. Add required metadata
    privateJwk.alg = 'ES256'
    privateJwk.use = 'sig'
    privateJwk.kid = 'key-1'

    publicJwk.alg = 'ES256'
    publicJwk.use = 'sig'
    publicJwk.kid = 'key-1'

    console.log(`Public key: ${JSON.stringify(publicJwk)}`)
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
    res.status(500).json({ error: 'Failed to create participant' })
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

