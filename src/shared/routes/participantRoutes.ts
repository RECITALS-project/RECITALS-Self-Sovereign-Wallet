import { Participant } from '../../db/entities/Participant.js'
import { dbConnection } from '../../db/index.js'
import { Request, Response } from "express"

export async function createParticipant(req: Request, res: Response): Promise<void> {
  try {
    const participantRepo = dbConnection.getRepository(Participant)

    const participant = new Participant()
    participant.title = req.body.title
    participant.role = req.body.role
    await participantRepo.save(participant)

    res.status(201).json(participant)
  } catch (err) {
    console.error('Failed to create participant:', err)
    res.status(500).json({ error: 'Failed to create participant' })
  }
}

export async function getParticipant(req: Request<{ id: number }>, res: Response<Participant | { error: string }>): Promise<void> {
  try {
    const participantRepo = dbConnection.getRepository(Participant);

    if (isNaN(req.params.id)) {
      res.status(400).json({ error: 'Invalid participant ID provided.' });
      return;
    }

    const participant = await participantRepo.findOneBy({ id: req.params.id });

    if (!participant) {
      res.status(404).json({ error: `Participant with ID ${req.params.id} not found.` });
      return;
    }

    res.status(200).json(participant);
  } catch (error) {
    console.error('Error fetching participant:', error);
    res.status(500).json({ error: 'Failed to fetch participant.' });
  }
}

export async function getAllParticipants(req: Request, res: Response<Participant[] | { error: string }>): Promise<void> {
  try {
    const participantRepo = dbConnection.getRepository(Participant);
    const participants = await participantRepo.find()

    if (!participants) {
      res.status(404).json({ error: `Participants not found in the database.` });
      return;
    }

    res.status(200).json(participants);
  } catch (err) {
    console.error('Error fetching participant:', err);
    res.status(500).json({ error: 'Failed to fetch participant.' });
  }
}

export async function updateParticipant(
  req: Request<{ id: number }, {}, { title?: string; role?: "issuer" | "holder" | "verifier" }>,
  res: Response<Participant | { error: string }>
): Promise<void> {
  try {
    const participantRepo = dbConnection.getRepository(Participant);

    if (isNaN(req.params.id)) {
      res.status(400).json({ error: 'Invalid participant ID provided.' });
      return;
    }

    const participant = await participantRepo.findOneBy({ id: req.params.id });

    if (!participant) {
      res.status(404).json({ error: `Participant with ID ${req.params.id} not found.` });
      return;
    }

    if (req.body.title !== undefined) participant.title = req.body.title;
    if (req.body.role !== undefined) {
      const allowedRoles = ["issuer", "holder", "verifier"] as const;
      if (allowedRoles.includes(req.body.role)) {
        participant.role = req.body.role as typeof allowedRoles[number];
      } else {
        res.status(400).json({ error: 'Invalid role provided.' });
        return;
      }
    }

    await participantRepo.save(participant);

    res.status(200).json(participant);
  } catch (error) {
    console.error('Error updating participant:', error);
    res.status(500).json({ error: 'Failed to update participant.' });
  }
}

export async function deleteParticipant(req: Request<{ id: number }>, res: Response<{ message: string } | { error: string }>): Promise<void> {
  try {
    const participantRepo = dbConnection.getRepository(Participant);

    if (isNaN(req.params.id)) {
      res.status(400).json({ error: 'Invalid participant ID provided.' })
      return
    }

    const participant = await participantRepo.findOneBy({ id: req.params.id });

    if (!participant) {
      res.status(404).json({ error: `Participant with ID ${req.params.id} not found.` })
      return
    }

    await participantRepo.remove(participant);

    res.status(204).json()
    return
  } catch (error) {
    console.error('Error deleting participant:', error);
    res.status(500).json({ error: 'Failed to delete participant.' })
    return
  }
}