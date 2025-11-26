import { Request, Response } from 'express'
import { dbConnection } from '../../db/index.js'
import { VerifiableCredential } from '../../db/entities/VerifiableCredential.js'
import { In } from 'typeorm'

export async function deleteVcRoute(req: Request, res: Response): Promise<void> {
  const { ids } = req.body

  if (!Array.isArray(ids) || ids.length === 0) {
    res.status(400).json({ error: 'Please provide an array of VC ids' })
    return
  }

  try {
    const vcRepo = dbConnection.getRepository(VerifiableCredential)
    const vcs = await vcRepo.findBy({id: In(ids)})

    if (vcs.length === 0) {
      res.status(404).json({ error: 'No matching VCs found for the provided ids' })
      return
    }

    await vcRepo.remove(vcs)

    const deletedIds = vcs.map(vc => vc.id)
    const ignoredIds = ids.filter(id => !deletedIds.includes(id))

    res.status(200).json({
      message: 'VCs deleted successfully',
      deletedIds,
      ignoredIds,
    })
  } catch (err) {
    console.error('Error deleting VCs:', err)
    res.status(500).json({ error: 'Failed to delete VCs' })
  }
}
