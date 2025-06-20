// src/verifier/index.ts
import express from 'express';
import { agent } from '../agent'; 
import { Request, Response } from 'express';

const app = express();
const PORT = process.env.VERIFIER_PORT || 3001;

app.use(express.json());

//Endpoint to receive and verify a VP
app.post('/verify-vp', async (req: Request, res: Response) => {
    const vp = req.body.verifiablePresentation;

    if(!vp){
        res.status(400).json({error: 'Missing verifiablePresentation in request body'});
        return;
    }

    try{
        const result = await agent.verifyPresentation({presentation: vp});

        if(result.verified) {
            res.status(200).json({message: 'Presentation verified', result});
        } else {
            res.status(400).json({error: 'Presentation verification failed'});
        }
    } catch (e) {
        res.status(500).json({error: (e as Error).message});
    }
});

//Start the verifier server
app.listen(PORT, () => {
    console.log(`Verifier API listening at http://localhost:${PORT}`);
})