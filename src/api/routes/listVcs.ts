import { Request, Response } from 'express'
import { dbConnection } from '../../db'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential'

export async function listVcsRoute(_req: Request, res: Response): Promise<void> {
  try {
    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const vcs = await vcRepo.find()

    const result = vcs.map(vc => ({
      id: vc.id,
      type: vc.type,
      issuer: vc.issuer,
      subject: vc.subject,
      created_at: vc.created_at,
      jwt: vc.jwt,
    }))

    res.status(200).json({ credentials: result })
  } catch (err) {
    console.error('Failed to list VCs:', err)
    res.status(500).json({ error: 'Failed to list VCs' })
  }
}
