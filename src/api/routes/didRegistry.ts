import { Request, Response } from 'express'
import { dbConnection } from '../../db'
import { DidRegistry } from '../../db/entities/DidRegistry'

export async function registerDid(req: Request, res: Response): Promise<void>  {
  const { did, publicKeyJwk } = req.body

  if (!did || !publicKeyJwk) {
    res.status(400).json({ error: 'Missing did or publicKeyJwk' })
    return
  }

  const repo = dbConnection.getRepository(DidRegistry)
  const existing = await repo.findOneBy({ did })

  if (existing) {
    res.status(409).json({ error: 'DID already registered' })
    return
  }

  const entry = repo.create({ did, publicKeyJwk })
  await repo.save(entry)

  res.status(201).json({ message: 'DID registered', did })
}

export async function getDid(req: Request, res: Response): Promise<void>  {
  const { did } = req.params

  const repo = dbConnection.getRepository(DidRegistry)
  const record = await repo.findOneBy({ did })

  if (!record) {
    res.status(404).json({ error: 'DID not found' })
    return
  }

  res.status(200).json({ publicKeyJwk: record.publicKeyJwk })
}
