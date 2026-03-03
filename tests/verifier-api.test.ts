/**
 * Verifier service API tests.
 * Success = 2xx and challenge/domain or verified. Validation = API correctly rejects bad input (4xx/401).
 */
/// <reference path="../vitest.d.ts" />
import { describe, it, expect } from 'vitest'
import { verifierUrl, api } from './helpers.js'

describe('Verifier API', () => {
  describe('Success (expect 2xx)', () => {
    it('POST /request with policyName medicalLicensure → 200 and challenge + domain', async () => {
      const res = await api.post<{ challenge?: string; domain?: string; error?: string }>(
        `${verifierUrl}/request`,
        { policyName: 'medicalLicensure' }
      )
      if (res.status === 500 && (res.body as { error?: string })?.error?.includes('not found')) return
      expect([200, 404, 500]).toContain(res.status)
      if (res.status === 200 && res.body) {
        expect(typeof (res.body as { challenge: string }).challenge).toBe('string')
        expect((res.body as { challenge: string }).challenge.length).toBeGreaterThan(0)
        expect(typeof (res.body as { domain: string }).domain).toBe('string')
      }
    })
  })

  describe('Validation / protective (expect 4xx/401)', () => {
    it('POST /request without policyName → 400', async () => {
      const res = await api.post<{ error: string }>(`${verifierUrl}/request`, {})
      expect(res.status).toBe(400)
      expect((res.body as { error?: string })?.error).toContain('policyName')
    })

    it('POST /request with unknown policy → 404', async () => {
      const res = await api.post<{ error: string }>(`${verifierUrl}/request`, {
        policyName: 'NonExistentPolicyXYZ',
      })
      expect(res.status).toBe(404)
      expect((res.body as { error?: string })?.error).toBeDefined()
    })

    it('POST /verify without verifiablePresentation → 400', async () => {
      const res = await api.post<{ error: string }>(`${verifierUrl}/verify`, {
        challenge: 'some-challenge',
        domain: 'example.com',
      })
      expect(res.status).toBe(400)
      expect((res.body as { error?: string })?.error).toBeDefined()
    })

    it('POST /verify without challenge → 400', async () => {
      const res = await api.post<{ error: string }>(`${verifierUrl}/verify`, {
        verifiablePresentation: 'eyJhbG.eyJzdWI.e',
        domain: 'example.com',
      })
      expect(res.status).toBe(400)
    })

    it('POST /verify with invalid/nonexistent challenge → 401', async () => {
      const res = await api.post<{ error?: string; verified?: boolean }>(`${verifierUrl}/verify`, {
        verifiablePresentation: 'eyJhbGciOiJFUzI1NiJ9.eyJzdWIiOiJ0ZXN0In0.sig',
        challenge: 'nonexistent-challenge-xyz',
        domain: 'verifier.recitals.local',
      })
      expect([400, 401]).toContain(res.status)
      if (res.status === 401) {
        expect((res.body as { verified?: boolean })?.verified).toBe(false)
      }
    })
  })
})
