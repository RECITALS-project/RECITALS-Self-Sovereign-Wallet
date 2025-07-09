import { Request, Response } from 'express'
import { randomBytes } from 'crypto'

export async function requestPresentationRoute(_req: Request, res: Response): Promise<void> {
  try {
    const nonce = randomBytes(16).toString('hex')
    const domain = 'verifier.recitals.local' // or your actual domain

    res.status(200).json({
      domain,
      nonce,
    })
    
  } catch (err) {
    console.error('Failed to generate presentation request:', err)
    res.status(500).json({ error: 'Could not create presentation request' })
  }
}
