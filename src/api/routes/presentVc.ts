import { Request, Response } from 'express'
import { agent } from '../../agent'
import { dbConnection } from '../../db'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential'
import { Identity } from '../../db/entities/Identity'

export async function presentVcRoute(req: Request, res: Response): Promise<void> {
  try {
    const { nonce, domain } = req.body

    const identityRepo = dbConnection.getRepository(Identity)
    const holder = await identityRepo.findOneBy({ role: 'holder' })

    if (!holder) {
      res.status(500).json({ error: 'Holder DID not found' })
      return
    }

    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const vcs = await vcRepo.find()

    const vp = await agent.createVerifiablePresentation({
      presentation: {
        holder: holder.did,
        verifiableCredential: vcs.map(vc => vc.jwt),
      },
      proofFormat: 'jwt',
      challenge: nonce,
      domain: domain,
    })

    res.status(200).json({ verifiablePresentation: vp })
  } catch (err) {
    console.error('Error creating presentation:', err)
    res.status(500).json({ error: 'Failed to generate VP' })
  }
}
