// src/api/routes/requestVc.ts
import { Request, Response } from 'express';
import axios from 'axios';
import { agent } from '../../agent';

export async function requestVcRoute(req: Request, res: Response): Promise<void> {
  const { type } = req.body;

  if (!type) {
    res.status(400).json({ error: 'Missing VC type in request body (e.g., "medicalWorker")' });
    return;
  }

  try {
    // Get holder DID
    const holder = await agent.didManagerGetByAlias({ alias: 'default' });
    const holderDid = holder.did;

    // Request VC from issuer
    const issuerResponse = await axios.post('http://localhost:3002/issue-vc', {
      type,
      subjectDid: holderDid,
      subjectData: {
        name: 'Alice Test',
        role: 'medical assistant',
        licenseId: 'MED1234567',
      }
    });

    const vc = issuerResponse.data?.verifiableCredential;

    if (!vc) {
      res.status(500).json({ error: 'No verifiableCredential returned from issuer' });
      return;
    }

    // Step 2: Ensure the VC is issued to this holder
    const vcSubjectId = vc.credentialSubject?.id;

    if (!vcSubjectId || vcSubjectId !== holderDid) {
      res.status(400).json({
        error: 'Credential subject ID does not match the holder DID',
        expected: holderDid,
        received: vcSubjectId || 'undefined',
      });
      return;
    }

    // Step 3: Store the verified VC
    await agent.dataStoreSaveVerifiableCredential({ verifiableCredential: vc });

    res.status(200).json({ message: '✅ VC successfully requested, verified, and stored', hash: vc.hash });
  } catch (e) {
    console.error('❌ Error requesting VC:', e);
    res.status(500).json({ error: (e as Error).message || 'Unknown error' });
  }
}
