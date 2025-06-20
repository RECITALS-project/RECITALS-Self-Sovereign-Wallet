// src/issuer/routes/issueVc.ts
import { Request, Response } from 'express';
import { agent } from '../../agent';
import fs from 'fs';
import path from 'path';

export async function issueVcRoute(req: Request, res: Response): Promise<void> {
  const { subjectDid, type, subjectData } = req.body;

  if (!subjectDid || !type || !subjectData) {
    res.status(400).json({ error: 'Missing did, type, or subjectData in body' });
    return;
  }

  try {
    // Load the VC template from file
    const templatePath = path.join(__dirname, '../credentials', `${type}.json`);
    if (!fs.existsSync(templatePath)) {
      res.status(404).json({ error: `Credential template "${type}" not found` });
      return;
    }

    const templateContent = fs.readFileSync(templatePath, 'utf-8');
    const template = JSON.parse(templateContent);

    const issuer = await agent.didManagerGetByAlias({ alias: 'default' });

    // Populate the VC with request data
    const credential = {
      ...template,
      issuer: { id: issuer.did },
      issuanceDate: new Date().toISOString(),
      credentialSubject: {
        id: subjectDid,
        ...subjectData,
      },
    };


    const signedVc = await agent.createVerifiableCredential({
      credential,
      proofFormat: 'jwt',
    });

    res.status(201).json({ verifiableCredential: signedVc });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
}
