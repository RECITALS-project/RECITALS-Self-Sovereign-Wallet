import { Request, Response } from 'express'
import { randomBytes } from 'crypto'

export async function requestPresentationRoute(req: Request, res: Response): Promise<void> {
  try {
    const nonce = randomBytes(16).toString('hex')
    const domain = 'verifier.recitals.local'
    const { requestedType } = req.body

    res.status(200).json({
      domain,
      nonce,
      ...(requestedType ? { requestedType } : {}) // include if present
    })
    
  } catch (err) {
    console.error('Failed to generate presentation request:', err)
    res.status(500).json({ error: 'Could not create presentation request' })
  }
}
