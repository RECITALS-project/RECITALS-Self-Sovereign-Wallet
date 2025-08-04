import { generateKeyPair, exportJWK } from 'jose'

export async function generateKeyPairJwk() {
  const { publicKey, privateKey } = await generateKeyPair('ES256', {extractable: true})

  const publicJwk = await exportJWK(publicKey)
  const privateJwk = await exportJWK(privateKey)

  return { publicJwk, privateJwk }
}
