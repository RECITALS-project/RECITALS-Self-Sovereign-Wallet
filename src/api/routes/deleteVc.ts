import { Request, Response } from 'express';
import { agent } from '../../agent';

export async function deleteVcRoute(req: Request, res: Response): Promise<void> {
    
    const {hashes} = req.body

    if(!Array.isArray(hashes) || hashes.length === 0){
        res.status(400).json({error: 'Please provide an array of VC hashes'});
        return;
    }

    try {
        const allCredentials = await agent.dataStoreORMGetVerifiableCredentials();

        //Check if hashes match
        const matchedHashes: string[] = [];

        for (const vc of allCredentials) {
            if (hashes.includes(vc.hash)) {
                matchedHashes.push(vc.hash);
            }
        }

        if  (matchedHashes.length === 0){
            res.status(404).json({error: 'No matching VCs found for the provided hashes'});
            return;
        }

        for (const hash of matchedHashes) {
            await agent.dataStoreDeleteVerifiableCredential({ hash: hash });
        }

        res.status(200).json({
            message: 'VC deleted successfully',
            matchedHashes,
            ignoredHashes: hashes.filter(h => !matchedHashes.includes(h)),
        });
    } catch (e) {
        res.status(500).json({error: (e as Error).message});
    }
}