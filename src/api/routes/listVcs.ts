import { Request, Response } from 'express';
import { agent } from '../../agent';

export async function listVcsRoute(_req: Request, res: Response): Promise<void> {
  try {
    const vcs = await agent.dataStoreORMGetVerifiableCredentials();
    res.status(200).json({ vcs });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
}
