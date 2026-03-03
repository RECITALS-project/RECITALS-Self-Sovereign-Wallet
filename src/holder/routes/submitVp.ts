import { Request, Response } from 'express'

/**
 * Submit a pre-signed Verifiable Presentation (standard self-sovereign flow).
 * The client signs the VP with the holder key (e.g. DeviceKeySigner / WebCryptoSigner);
 * the backend never sees the holder's private key.
 */
export async function submitVpRoute(req: Request, res: Response): Promise<void> {
  try {
    const { verifiablePresentation } = req.body

    if (!verifiablePresentation || typeof verifiablePresentation !== 'string') {
      res.status(400).json({
        error: 'Request must include verifiablePresentation (string, the signed VP JWT)',
      })
      return
    }

    const vpJwt = verifiablePresentation.trim()
    if (!vpJwt) {
      res.status(400).json({
        error: 'verifiablePresentation must be a non-empty JWT string',
      })
      return
    }

    // Basic JWT shape check (header.payload.signature)
    const parts = vpJwt.split('.')
    if (parts.length !== 3) {
      res.status(400).json({
        error: 'verifiablePresentation must be a valid JWT (header.payload.signature)',
      })
      return
    }

    res.status(200).json({ verifiablePresentation: vpJwt })
  } catch (err) {
    console.error('Error in submit-vp:', err)
    res.status(500).json({ error: 'Internal error during VP submit' })
  }
}
