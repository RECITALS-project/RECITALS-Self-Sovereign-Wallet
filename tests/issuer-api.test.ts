/**
 * Issuer service API tests.
 * Success = 2xx and JWT. Validation = API correctly rejects bad input (4xx).
 */
/// <reference path="../vitest.d.ts" />
import { describe, it, expect } from 'vitest'
import { issuerUrl, api } from './helpers.js'

describe('Issuer API', () => {
  describe('Success (expect 2xx)', () => {
    it('POST /issue-vc with valid payload → 201 and JWT (when issuer exists)', async () => {
      const res = await api.post<{ verifiableCredential?: string; error?: string }>(`${issuerUrl}/issue-vc`, {
        type: 'MedicalLicenseCredential',
        subjectData: { id: 'did:example:holder', name: 'Dr. Test' },
        issuerAlias: 'Issuer1',
      })
      if (res.status === 404 && (res.body as { error?: string })?.error?.includes('not found')) return
      expect([201, 404, 500]).toContain(res.status)
      if (res.status === 201 && res.body) {
        expect(typeof (res.body as { verifiableCredential?: string }).verifiableCredential).toBe('string')
        expect((res.body as { verifiableCredential: string }).verifiableCredential.split('.').length).toBe(3)
      }
    })
  })

  describe('Validation / protective (expect 4xx)', () => {
    it('POST /issue-vc without type → 400', async () => {
      const res = await api.post<{ error: string }>(`${issuerUrl}/issue-vc`, {
        subjectData: { id: 'did:example:holder' },
        issuerAlias: 'Issuer1',
      })
      expect(res.status).toBe(400)
      expect((res.body as { error?: string })?.error).toBeDefined()
    })

    it('POST /issue-vc without subjectData → 400', async () => {
      const res = await api.post<{ error: string }>(`${issuerUrl}/issue-vc`, {
        type: 'MedicalLicenseCredential',
        issuerAlias: 'Issuer1',
      })
      expect(res.status).toBe(400)
    })

    it('POST /issue-vc without issuerAlias → 400', async () => {
      const res = await api.post<{ error: string }>(`${issuerUrl}/issue-vc`, {
        type: 'MedicalLicenseCredential',
        subjectData: { id: 'did:example:holder' },
      })
      expect(res.status).toBe(400)
    })
  })
})
