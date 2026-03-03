/**
 * Test helpers: base URLs and API call wrappers.
 * Requires Shared (3000), Holder (3001), Issuer (3002), Verifier (3003) to be running.
 */

export const sharedUrl = process.env.SHARED_URL ?? 'http://localhost:3000'
export const holderUrl = process.env.HOLDER_URL ?? 'http://localhost:3001'
export const issuerUrl = process.env.ISSUER_URL ?? 'http://localhost:3002'
export const verifierUrl = process.env.VERIFIER_URL ?? 'http://localhost:3003'

export type ApiResponse<T = unknown> = {
  status: number
  ok: boolean
  body: T | undefined
  text: string
}

async function request<T = unknown>(
  url: string,
  options: { method?: string; body?: object } = {}
): Promise<ApiResponse<T>> {
  const { method = 'GET', body } = options
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let parsed: T | undefined
  try {
    parsed = text ? (JSON.parse(text) as T) : undefined
  } catch {
    parsed = undefined
  }
  return { status: res.status, ok: res.ok, body: parsed, text }
}

export const api = {
  get: <T = unknown>(url: string) => request<T>(url, { method: 'GET' }),
  post: <T = unknown>(url: string, body: object) => request<T>(url, { method: 'POST', body }),
  patch: <T = unknown>(url: string, body: object) => request<T>(url, { method: 'PATCH', body }),
  delete: <T = unknown>(url: string, body?: object) =>
    request<T>(url, body ? { method: 'DELETE', body } : { method: 'DELETE' }),
}
