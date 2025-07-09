import { generateKeyPair } from 'jose'

export async function generateKeyPairJwk() {
  const { publicKey, privateKey } = await generateKeyPair('ES256')

  const publicJwk = await (publicKey as any).export({ format: 'jwk' })
  const privateJwk = await (privateKey as any).export({ format: 'jwk' })

  return { publicJwk, privateJwk }
}