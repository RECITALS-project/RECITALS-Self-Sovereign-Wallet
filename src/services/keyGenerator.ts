import { generateKeyPair, exportJWK } from 'jose'

export async function generateKeyPairJwk() {
  const { publicKey } = await generateKeyPair('ES256', { extractable: false })

  const publicJwk = await exportJWK(publicKey)
 
  return { publicJwk}
}
