/**
 * Holder API tests. Success = 2xx. Validation = correct 4xx (protective rules).
 */
/// <reference path="../vitest.d.ts" />
import { describe, it, expect } from 'vitest'
import { holderUrl, api } from './helpers.js'

describe('Holder API', () => {
  describe('Success (expect 2xx)', () => {
  it('GET /list-vcs → 200 with count and credentials array', async () => {
    const res = await api.get<{ count: number; credentials: unknown[] }>(`${holderUrl}/list-vcs`)
    expect(res.status).toBe(200)
    expect(res.ok).toBe(true)
    expect(res.body).toBeDefined()
    expect(typeof (res.body as { count?: number }).count).toBe('number')
    expect(Array.isArray((res.body as { credentials?: unknown[] }).credentials)).toBe(true)
  })

  it('POST /list-vcs with empty body → 200 same shape', async () => {
    const res = await api.post<{ count: number; credentials: unknown[] }>(`${holderUrl}/list-vcs`, {})
    expect(res.status).toBe(200)
    expect(res.body).toBeDefined()
    expect(Array.isArray((res.body as { credentials?: unknown[] }).credentials)).toBe(true)
  })
  })

  describe('Validation / protective (expect 4xx)', () => {
  it('POST /request-vc without type → 400', async () => {
    const res = await api.post<{ error: string }>(`${holderUrl}/request-vc`, {
      subjectData: { name: 'Test' },
      issuerAlias: 'SomeIssuer',
    })
    expect(res.status).toBe(400)
    expect((res.body as { error?: string })?.error).toBeDefined()
  })

  it('POST /request-vc without subjectData → 400', async () => {
    const res = await api.post<{ error: string }>(`${holderUrl}/request-vc`, {
      type: 'TestCredential',
      issuerAlias: 'SomeIssuer',
    })
    expect(res.status).toBe(400)
  })

  it('POST /request-vc without issuerAlias → 400', async () => {
    const res = await api.post<{ error: string }>(`${holderUrl}/request-vc`, {
      type: 'TestCredential',
      subjectData: {},
    })
    expect(res.status).toBe(400)
  })

  it('POST /present-vc without challenge → 400', async () => {
    const res = await api.post<{ error: string }>(`${holderUrl}/present-vc`, {
      domain: 'example.com',
      vcIds: [1],
    })
    expect(res.status).toBe(400)
    expect((res.body as { error?: string })?.error).toContain('challenge')
  })

  it('POST /present-vc without domain → 400', async () => {
    const res = await api.post<{ error: string }>(`${holderUrl}/present-vc`, {
      challenge: 'ch1',
      vcIds: [1],
    })
    expect(res.status).toBe(400)
  })

  it('POST /present-vc with vcIds not array → 400', async () => {
    const res = await api.post<{ error: string }>(`${holderUrl}/present-vc`, {
      challenge: 'ch1',
      domain: 'example.com',
      vcIds: 'not-array',
    })
    expect(res.status).toBe(400)
  })

  it('DELETE /delete-vc without ids → 400', async () => {
    const res = await api.delete<{ error: string }>(`${holderUrl}/delete-vc`, {})
    expect(res.status).toBe(400)
    expect((res.body as { error?: string })?.error).toBeDefined()
  })

  it('DELETE /delete-vc with empty ids → 400', async () => {
    const res = await api.delete<{ error: string }>(`${holderUrl}/delete-vc`, { ids: [] })
    expect(res.status).toBe(400)
  })
  })
})
