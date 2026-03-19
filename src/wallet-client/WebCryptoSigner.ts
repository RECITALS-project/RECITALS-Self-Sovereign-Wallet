/**
 * Web platform implementation of DeviceKeySigner using Web Crypto API.
 * Use in browser or Node (with global crypto). Keys are non-exportable when possible.
 * This is a reference for the cross-platform wallet; not used by the backend.
 */
import type { DeviceKeySigner } from './DeviceKeySigner.js'
import { loadKey, saveKey, type StoredKey } from './NodeKeyStore.js'

const ALG = { name: 'ECDSA', hash: 'SHA-256' } as const
const CURVE = 'P-256'
const KEY_USAGE: KeyUsage[] = ['sign', 'verify']

const DB_NAME = 'wallet-device-keys'
const DB_VERSION = 1
const STORE_NAME = 'keys'

function toUint8Array(data: Uint8Array | string): Uint8Array {
  if (typeof data === 'string') {
    return new TextEncoder().encode(data)
  }
  return data
}

function base64UrlEncode(bytes: ArrayBuffer | Uint8Array): string {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  let binary = ''
  for (let i = 0; i < u8.length; i++) binary += String.fromCharCode(u8[i])
  const b64 = typeof btoa !== 'undefined' ? btoa(binary) : Buffer.from(u8).toString('base64')
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * Convert a DER-encoded ECDSA signature (from WebCrypto) into
 * raw R||S format as required by JOSE / ES256.
 *
 * This implementation is tailored for P-256 (32-byte R and S).
 */
function derToJose(der: ArrayBuffer, keySizeBits = 256): string {
  const bytes = new Uint8Array(der)
  const keyBytes = keySizeBits / 8

  // Some environments (or future WebCrypto versions) may already return
  // raw R||S format for ECDSA signatures. In that case, we just need to
  // base64url-encode the 64-byte buffer.
  if (bytes[0] !== 0x30) {
    if (bytes.length === keyBytes * 2) {
      return base64UrlEncode(bytes)
    }
    throw new Error('Invalid ECDSA signature: expected SEQUENCE (0x30) or raw R||S')
  }

  // Basic ASN.1 DER structure:
  // 0: 0x30 (SEQUENCE)
  // 1: length
  // 2: 0x02 (INTEGER)
  // 3: R length
  // 4..: R
  // ..: 0x02 (INTEGER)
  // ..: S length
  // ..: S
  if (bytes[0] !== 0x30) {
    throw new Error('Invalid ECDSA signature: expected SEQUENCE (0x30)')
  }

  let offset = 2
  if (bytes[offset] !== 0x02) {
    throw new Error('Invalid ECDSA signature: expected INTEGER for R')
  }

  const rLen = bytes[offset + 1]
  let rStart = offset + 2
  let rEnd = rStart + rLen
  let r = bytes.subarray(rStart, rEnd)

  offset = rEnd
  if (bytes[offset] !== 0x02) {
    throw new Error('Invalid ECDSA signature: expected INTEGER for S')
  }

  const sLen = bytes[offset + 1]
  const sStart = offset + 2
  const sEnd = sStart + sLen
  let s = bytes.subarray(sStart, sEnd)

  // Trim leading zeros if present (ASN.1 INTEGER sign padding)
  while (r.length > 1 && r[0] === 0x00) {
    r = r.subarray(1)
  }
  while (s.length > 1 && s[0] === 0x00) {
    s = s.subarray(1)
  }

  // Left-pad R and S to fixed length
  const rPadded = new Uint8Array(keyBytes)
  const sPadded = new Uint8Array(keyBytes)

  rPadded.set(r.subarray(Math.max(0, r.length - keyBytes)), keyBytes - Math.min(keyBytes, r.length))
  sPadded.set(s.subarray(Math.max(0, s.length - keyBytes)), keyBytes - Math.min(keyBytes, s.length))

  const jose = new Uint8Array(keyBytes * 2)
  jose.set(rPadded, 0)
  jose.set(sPadded, keyBytes)

  return base64UrlEncode(jose)
}

/**
 * In-memory fallback store for environments without IndexedDB (e.g. tests, Node).
 */
const memoryKeyStore = new Map<string, CryptoKeyPair>()

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openKeyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB is not available in this environment'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function loadKeyPair(keyId: string): Promise<CryptoKeyPair | undefined> {
  if (!hasIndexedDb()) {
    // Node path: use file‑based keystore
    const stored = await loadKey(keyId)
    if (!stored) return undefined

    const publicKey = await crypto.subtle.importKey(
      'jwk',
      stored.publicJwk,
      { name: 'ECDSA', namedCurve: CURVE },
      true,
      ['verify'],
    )

    const privateKey = await crypto.subtle.importKey(
      'jwk',
      stored.privateJwk,
      { name: 'ECDSA', namedCurve: CURVE },
      false,
      ['sign'],
    )

    return { publicKey, privateKey } as CryptoKeyPair
  }

  // existing IndexedDB branch stays the same below
  if (!hasIndexedDb()) {
    return memoryKeyStore.get(keyId)
  }

  const db = await openKeyDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.get(keyId)

    req.onsuccess = () => {
      resolve(req.result as CryptoKeyPair | undefined)
    }
    req.onerror = () => reject(req.error)
  })
}

async function saveKeyPair(keyId: string, pair: CryptoKeyPair): Promise<void> {
  if (!hasIndexedDb()) {
    const publicJwk = await crypto.subtle.exportKey('jwk', pair.publicKey)
    const privateJwk = await crypto.subtle.exportKey('jwk', pair.privateKey)

    await saveKey({
      keyId,
      publicJwk: publicJwk as JsonWebKey,
      privateJwk: privateJwk as JsonWebKey,
      createdAt: new Date().toISOString(),
    })
    return
  }

  // existing IndexedDB branch unchanged
  memoryKeyStore.set(keyId, pair)

  const db = await openKeyDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const req = store.put(pair, keyId)

    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export class WebCryptoSigner implements DeviceKeySigner {
  async getOrCreateKey(keyId: string): Promise<void> {
    const existing = await loadKeyPair(keyId)
    if (existing) return

    const extractable = !hasIndexedDb() // Node: true (we need to export); browser: false

    const pair = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: CURVE },
      extractable,
      KEY_USAGE,
    )
    await saveKeyPair(keyId, pair as CryptoKeyPair)
  }

  async sign(keyId: string, data: Uint8Array | string): Promise<string> {
    const pair = await loadKeyPair(keyId)
    if (!pair) throw new Error(`Key not found: ${keyId}`)
    const payload = toUint8Array(data)
    const sig = await crypto.subtle.sign(
      ALG,
      pair.privateKey,
      payload as unknown as ArrayBuffer
    )
    return derToJose(sig, 256)
  }

  async getPublicKeyJwk(keyId: string): Promise<JsonWebKey> {
    const pair = await loadKeyPair(keyId)
    if (!pair) throw new Error(`Key not found: ${keyId}`)
    const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey)
    return {
      ...jwk,
      alg: 'ES256',
      use: 'sig',
      kid: keyId,
    } as JsonWebKey
  }
}
