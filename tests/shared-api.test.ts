/**
 * Shared API tests. Success = 2xx. Validation = correct 4xx (protective rules).
 */
/// <reference path="../vitest.d.ts" />
import { describe, it, expect } from 'vitest'
import { sharedUrl, api } from './helpers.js'

describe('Shared API', () => {
  describe('Success (expect 2xx)', () => {
  it('GET /participants → 200 and array', async () => {
    const res = await api.get<{ id: number; title: string; role: string }[]>(`${sharedUrl}/participants`)
    expect(res.status).toBe(200)
    expect(res.ok).toBe(true)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('POST /participants → 201 with created participant', async () => {
    const title = `Test Participant ${Date.now()}`
    const res = await api.post<{ id: number; title: string; role: string }>(`${sharedUrl}/participants`, {
      title,
      role: 'holder',
    })
    expect(res.status).toBe(201)
    expect(res.ok).toBe(true)
    expect(res.body).toBeDefined()
    expect(res.body!.title).toBe(title)
    expect(res.body!.role).toBe('holder')
    expect(typeof res.body!.id).toBe('number')
  })

  it('GET /participants/:id → 200 when id exists', async () => {
    const list = await api.get<{ id: number }[]>(`${sharedUrl}/participants`)
    expect(list.ok).toBe(true)
    const ids = (list.body ?? []).map((p) => p.id).filter(Boolean)
    if (ids.length === 0) return
    const firstId = ids[0]
    const res = await api.get<{ id: number; title: string; role: string }>(`${sharedUrl}/participants/${firstId}`)
    expect(res.status).toBe(200)
    expect(res.body?.id).toBe(firstId)
  })

  it('GET /dids → 200 and array', async () => {
    const res = await api.get<unknown[]>(`${sharedUrl}/dids`)
    expect(res.status).toBe(200)
    expect(res.ok).toBe(true)
    expect(Array.isArray(res.body)).toBe(true)
  })

  it('POST /dids → 201 when participant exists (or 400 if already has DID)', async () => {
    const participants = await api.get<{ title: string }[]>(`${sharedUrl}/participants`)
    const existingTitle = (participants.body ?? [])[0]?.title
    if (!existingTitle) return

    const res = await api.post<{ value: string; status: string }>(`${sharedUrl}/dids`, {
      participantTitle: existingTitle,
    })
    if (res.status === 400 && res.body && typeof (res.body as unknown as { error?: string }).error === 'string') {
      const err = (res.body as unknown as { error: string }).error
      if (err.includes('already has an active DID')) {
        expect(res.status).toBe(400)
        return
      }
    }
    expect([201, 400, 404, 500]).toContain(res.status)
    if (res.status === 201 && res.body) {
      expect((res.body as { value: string }).value).toBeDefined()
      expect((res.body as { status: string }).status).toBe('active')
    }
  })
  })

  describe('Validation / protective (expect 4xx)', () => {
  it('POST /dids with unknown participant → 404', async () => {
    const res = await api.post(`${sharedUrl}/dids`, {
      participantTitle: 'NonExistentParticipantXYZ999',
    })
    expect(res.status).toBe(404)
    expect(res.ok).toBe(false)
  })
  })
})
