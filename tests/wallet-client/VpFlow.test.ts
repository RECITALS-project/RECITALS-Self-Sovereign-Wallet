import { describe, it, expect, beforeAll } from 'vitest'
import crypto from 'node:crypto'
import { importJWK, jwtVerify } from 'jose'
import { WebCryptoSigner } from '../../src/wallet-client/WebCryptoSigner.js'
import { buildAndSubmitVp } from '../../src/wallet-client/VpBuilder.js'
import { Response as FetchResponse } from 'node-fetch'

beforeAll(() => {
  if (!(globalThis as any).crypto || !(globalThis as any).crypto.subtle) {
    ;(globalThis as any).crypto = crypto.webcrypto
  }
})

describe('Web holder VP flow (client-side signing)', () => {
  it('builds a VP with WebCryptoSigner, submits it, and a verifier can validate it', async () => {
    const signer = new WebCryptoSigner()
    const holderDid = 'did:test:holder'
    const keyId = `${holderDid}#key-1`

    await signer.getOrCreateKey(keyId)

    const challenge = 'test-challenge-123'
    const domain = 'https://verifier.example.org'

    // Mock /submit-vp endpoint: echo back the VP JWT
    const mockFetch: typeof fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(init.body as string) : {}
      return new FetchResponse(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }) as unknown as Response
    }) as typeof fetch

    const { vpJwt, responseStatus, responseBody } = await buildAndSubmitVp(signer, {
      holderDid,
      keyId,
      challenge,
      domain,
      verifiableCredentials: ['vc-jwt-1', 'vc-jwt-2'],
      submitUrl: 'https://holder.example.org/submit-vp',
      fetchImpl: mockFetch,
    })

    expect(responseStatus).toBe(200)
    expect((responseBody as any).verifiablePresentation).toBe(vpJwt)

    // Verifier side: use jose + public JWK to verify the VP JWT
    const publicJwk = await signer.getPublicKeyJwk(keyId)
    const key = await importJWK(publicJwk, 'ES256')

    const { payload } = await jwtVerify(vpJwt, key, {
      algorithms: ['ES256'],
    })

    expect(payload.iss).toBe(holderDid)
    expect(payload.aud).toBe(domain)
    expect(payload.nonce).toBe(challenge)
    expect(Array.isArray((payload as any).vp?.verifiableCredential)).toBe(true)
  })
})

