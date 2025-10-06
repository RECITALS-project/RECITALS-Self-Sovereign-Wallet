import { Did } from "../../db/entities/Did"
import { dbConnection } from "../../db"
import { Request, Response } from "express"
import { Participant } from "../../db/entities/Participant"
const method = require("@or13/did-jwk") // Not secure, not the final one

export async function createDid(req: Request, res: Response): Promise<void> {
  try{
    const participantRepo = dbConnection.getRepository(Participant)
    const testParticipant = new Participant()
    testParticipant.title = 'Portuguese Ministry of Defense'
    testParticipant.role = 'verifier'
    await participantRepo.save(testParticipant)

    const didRepo = dbConnection.getRepository(Did)
    const did = new Did()

    const alg = 'EdDSA';
    const jwt = await method.generateKeyPair(alg)
    
    const did_text = method.toDid(jwt)

    did.value = did_text
    did.participant_id = testParticipant

    await didRepo.save(did)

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
    const { value, participant_id } = req.body;
    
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

    await didRepo.remove(did);

    res.status(204).json()
    return
  } catch (error) {
    console.error('Error deleting DID:', error);
    res.status(500).json({ error: 'Failed to delete DID.' })
    return
  }
}

