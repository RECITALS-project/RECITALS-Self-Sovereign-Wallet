import { agent } from '../agent/index.js'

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

  const signature = await agent.keyManagerSign({
    keyRef,
    data: signingInput,
    algorithm: header.alg,
  })

  return `${signingInput}.${signature}`
}

