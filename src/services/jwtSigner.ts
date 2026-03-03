import { agent } from '../agent/index.js'
import { getSigner } from '../security/signers/getSigner.js'

type JwtHeader = {
  alg: string
  typ?: string
  kid?: string
  [key: string]: unknown
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value).toString('base64url')
}

export async function signJwt(
  payload: Record<string, unknown>,
  header: JwtHeader,
  keyRef: string,
): Promise<string> {
  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedPayload = base64UrlEncode(JSON.stringify(payload))
  const signingInput = `${encodedHeader}.${encodedPayload}`

  const signer = getSigner(agent, keyRef)
  const signature = await signer.sign(signingInput)

  return `${signingInput}.${signature}`
}

