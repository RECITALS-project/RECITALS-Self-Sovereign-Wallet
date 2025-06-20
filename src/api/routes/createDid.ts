// src/api/routes/createDid.ts
import { agent } from '../../agent';
import { Request, Response } from 'express';

export async function createDid(req: Request, res: Response): Promise<void> {
  const dids = await agent.didManagerFind();

  if (dids.length > 0) {
    res.json({ did: dids[0].did });
    return
  }

  const identifier = await agent.didManagerCreate({ provider: 'did:key', alias: 'default',});
  res.status(201).json({ did: identifier.did });
  return
}
