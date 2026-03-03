import type { DeviceKeySigner } from './DeviceKeySigner.js'

export interface RegisterDidOptions {
  /** Title of the participant in the shared service (e.g. 'holder') */
  participantTitle: string
  /** Key identifier used by DeviceKeySigner (e.g. `${did}#key-1` or 'key-1') */
  keyId: string
  /** Base URL of the shared service (e.g. 'http://localhost:3000') */
  sharedServiceBaseUrl: string
  /** Optional fetch implementation override */
  fetchImpl?: typeof fetch
  /** Optional controller identifier for the DID record */
  controller?: string | null
}

export interface RegisterDidResult {
  did: string
  rawDidRecord: unknown
}

/**
 * Register a DID on the shared service and blockchain using the public JWK
 * from a device-held key (HSM / TEE / WebCrypto).
 *
 * The private key never leaves the device; only the public JWK is sent.
 */
export async function registerDidFromDeviceKey(
  signer: DeviceKeySigner,
  options: RegisterDidOptions,
): Promise<RegisterDidResult> {
  const { participantTitle, keyId, sharedServiceBaseUrl, fetchImpl, controller } = options

  const publicJwk = await signer.getPublicKeyJwk(keyId)

  const body: Record<string, unknown> = {
    participantTitle,
    publicJwk,
  }

  if (controller != null) {
    body.controller = controller
  }

  const _fetch = fetchImpl ?? fetch
  const res = await _fetch(`${sharedServiceBaseUrl.replace(/\/$/, '')}/dids/from-public-key`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  let didRecord: any
  try {
    didRecord = await res.json()
  } catch {
    didRecord = null
  }

  if (!res.ok) {
    const message =
      didRecord && typeof didRecord.error === 'string'
        ? didRecord.error
        : `Failed to register DID (status ${res.status})`
    throw new Error(message)
  }

  if (!didRecord || typeof didRecord.value !== 'string') {
    throw new Error('Shared service did not return a valid DID record (missing value)')
  }

  return {
    did: didRecord.value,
    rawDidRecord: didRecord,
  }
}

