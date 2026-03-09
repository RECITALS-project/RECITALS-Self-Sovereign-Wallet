import type { DeviceKeySigner } from './DeviceKeySigner.js'

export interface BuildVpOptions {
  /** Holder DID that owns the credentials and key (e.g. did:sideos:holder-1) */
  holderDid: string
  /** Key identifier used by DeviceKeySigner (e.g. 'holder-key-1' or `${holderDid}#key-1`) */
  keyId: string
  /**
   * Optional kid for the JWT header. Should match the DID document verification method id
   * (e.g. `${holderDid}#key-1`) so the verifier can resolve the key. If omitted, keyId is used.
   */
  headerKid?: string
  /** Challenge / nonce from verifier (or holder backend) */
  challenge: string
  /** Audience / domain string (who the VP is for) */
  domain: string
  /** Array of VC JWTs that will be embedded in the VP */
  verifiableCredentials: string[]
}

export interface SubmitVpOptions extends BuildVpOptions {
  /** Endpoint for the holder backend submit-vp route */
  submitUrl: string
  /** Optional fetch implementation (for React Native, testing, etc.) */
  fetchImpl?: typeof fetch
}

function base64UrlEncodeString(value: string): string {
  const encoder = new TextEncoder()
  const bytes = encoder.encode(value)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  const b64 =
    typeof btoa !== 'undefined'
      ? btoa(binary)
      : Buffer.from(bytes).toString('base64')
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function createJti(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // Fallback UUID v4-ish
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  // Set version and variant bits
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return [
    hex.substring(0, 8),
    hex.substring(8, 12),
    hex.substring(12, 16),
    hex.substring(16, 20),
    hex.substring(20),
  ].join('-')
}

/**
 * Build a VP JWT (ES256) using a device-held key.
 * The private key never leaves DeviceKeySigner / WebCryptoSigner.
 */
export async function buildVpJwt(
  signer: DeviceKeySigner,
  options: BuildVpOptions,
): Promise<string> {
  const { holderDid, keyId, headerKid, challenge, domain, verifiableCredentials } = options

  await signer.getOrCreateKey(keyId)

  const now = Math.floor(Date.now() / 1000)

  const payload = {
    holder: holderDid,
    vp: {
      '@context': ['https://www.w3.org/2018/credentials/v1'],
      type: 'VerifiablePresentation',
      verifiableCredential: verifiableCredentials,
    },
    nonce: challenge,
    iss: holderDid,
    aud: domain,
    iat: now,
    exp: now + 5 * 60,
    jti: createJti(),
  }

  const header = {
    alg: 'ES256',
    typ: 'JWT' as const,
    kid: headerKid ?? keyId,
  }

  const encodedHeader = base64UrlEncodeString(JSON.stringify(header))
  const encodedPayload = base64UrlEncodeString(JSON.stringify(payload))
  const signingInput = `${encodedHeader}.${encodedPayload}`

  const signature = await signer.sign(keyId, signingInput)

  return `${signingInput}.${signature}`
}

/**
 * Build and submit a VP to the holder backend /submit-vp endpoint.
 */
export async function buildAndSubmitVp(
  signer: DeviceKeySigner,
  options: SubmitVpOptions,
): Promise<{ vpJwt: string; responseStatus: number; responseBody: unknown }> {
  const { submitUrl, fetchImpl, ...buildOptions } = options
  const vpJwt = await buildVpJwt(signer, buildOptions)

  const _fetch = fetchImpl ?? fetch
  const res = await _fetch(submitUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ verifiablePresentation: vpJwt }),
  })

  let body: unknown
  try {
    body = await res.json()
  } catch {
    body = null
  }

  return {
    vpJwt,
    responseStatus: res.status,
    responseBody: body,
  }
}

