import { generateKeyPair, exportJWK } from 'jose'

/**
 * SECURITY NOTE:
 * This utility is for development/testing only.
 * In production, key generation MUST happen inside a secure environment
 * (HSM, TEE, or equivalent) and private keys must never be exportable.
 */

export async function generateKeyPairJwk() {
  const { publicKey } = await generateKeyPair('ES256', { extractable: false })

  const publicJwk = await exportJWK(publicKey)
 
  return { publicJwk}
}
