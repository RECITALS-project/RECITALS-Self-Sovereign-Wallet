import { Request, Response } from 'express';
import { agent } from '../../agent';
import axios from 'axios';

export async function presentVcRoute(req: Request, res: Response): Promise<void> {

    //Get VCs from the hashes on the body
    const {hashes} = req.body;

    if(!Array.isArray(hashes) || hashes.length === 0) {
        res.status(400).json({error: 'Please provide an array of VC hashes'});
        return;
    }

    try {

        // Get the holder DID
        const holder = await agent.didManagerGetByAlias({ alias: 'default' });
        const allCredentials = await agent.dataStoreORMGetVerifiableCredentials();

        const matchedVCs: any[] = [];
        const matchedHashes: string[] = [];

        for (const vc of allCredentials) {
            if (hashes.includes(vc.hash)) {
                matchedVCs.push(vc.verifiableCredential);
                matchedHashes.push(vc.hash);
            }
        }

        if (matchedVCs.length === 0) {
            res.status(404).json({ error: 'No matching VCs found for the provided hashes' });
            return;
        }

        // Create a Verifiable Presentation
        const presentation = await agent.createVerifiablePresentation({
            presentation: {
                holder: holder.did,
                verifiableCredential: matchedVCs,
            },
            proofFormat: 'jwt',
        });

        //Send the VP to the verifier
        const response = await axios.post('http://localhost:3001/verify-vp', {
            verifiablePresentation: presentation,
        });

        //Return Success
        res.status(200).json({
            message: 'VC presented successfully',
            matchedHashes,
            ignoredHashes: hashes.filter(h => !matchedHashes.includes(h)),
            verifierResponse: response.data,
        });

    } catch (e) {
        res.status(500).json({error: (e as Error).message});
    }
}