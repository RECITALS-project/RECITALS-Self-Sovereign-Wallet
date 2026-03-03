import { describe, it, expect, beforeAll } from 'vitest'
import crypto from 'node:crypto'
import { importJWK, jwtVerify } from 'jose'
import { WebCryptoSigner } from '../../src/wallet-client/WebCryptoSigner.js'

function base64UrlEncodeString(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  const b64 = Buffer.from(binary, 'binary').toString('base64')
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

beforeAll(() => {
  // Ensure WebCrypto is available for WebCryptoSigner in Node test environment
  if (!(globalThis as any).crypto || !(globalThis as any).crypto.subtle) {
    ;(globalThis as any).crypto = crypto.webcrypto
  }
})

describe('WebCryptoSigner', () => {
  it('produces ES256-compatible signatures that jose can verify', async () => {
    const signer = new WebCryptoSigner()
    const keyId = 'did:test:holder#key-1'

    await signer.getOrCreateKey(keyId)

    const header = {
      alg: 'ES256',
      typ: 'JWT',
      kid: keyId,
    }

    const payload = {
      iss: 'did:test:holder',
      sub: 'did:test:subject',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60,
      nonce: 'unit-test',
    }

    const encodedHeader = base64UrlEncodeString(JSON.stringify(header))
    const encodedPayload = base64UrlEncodeString(JSON.stringify(payload))
    const signingInput = `${encodedHeader}.${encodedPayload}`

    const signature = await signer.sign(keyId, signingInput)

    // Signature must decode to 64 raw bytes (R||S for P-256)
    const sigBytes = Buffer.from(signature.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    expect(sigBytes.length).toBe(64)

    const jwt = `${signingInput}.${signature}`

    const publicJwk = await signer.getPublicKeyJwk(keyId)
    const key = await importJWK(publicJwk, 'ES256')

    const { payload: verifiedPayload } = await jwtVerify(jwt, key, {
      algorithms: ['ES256'],
    })

    expect(verifiedPayload.iss).toBe(payload.iss)
    expect(verifiedPayload.nonce).toBe(payload.nonce)
  })
})

