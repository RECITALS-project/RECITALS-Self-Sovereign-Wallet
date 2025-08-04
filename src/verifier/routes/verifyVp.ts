import { Request, Response } from 'express'
import { agent } from '../../agent'

export async function verifyPresentationRoute(req: Request, res: Response): Promise<void> {
  const { verifiablePresentation, nonce, domain } = req.body;

  if (!verifiablePresentation || !nonce || !domain) {
    res.status(400).json({ error: 'Missing verifiablePresentation, nonce, or domain in request body' });
    return;
  }

  try {
    const result = await agent.verifyPresentation({
      presentation: verifiablePresentation,
      challenge: nonce,    
      domain: domain,       
      proofFormat: 'jwt'   
    })


    if (result.verified) {
      res.status(200).json({
        message: '✅ Verifiable Presentation is valid',
        result,
      })
    } else {
      res.status(400).json({
        error: '❌ Verifiable Presentation verification failed',
        result,
      })
    }
  } catch (err) {
    console.error('❌ Error verifying VP:', err)
    res.status(500).json({ error: 'Internal error during VP verification' })
  }
}
