// src/wallet-client/NodeKeyStore.ts
import { promises as fs } from 'fs'
import { createCipheriv, createDecipheriv, randomBytes, pbkdf2Sync } from 'crypto'
import path from 'path'

export type StoredKey = {
  keyId: string
  publicJwk: JsonWebKey
  privateJwk: JsonWebKey
  createdAt: string
}

type StoredKeyFile = {
  version: 1
  keys: Record<string, StoredKey>
}

const KEYS_FILE =
  process.env.WALLET_KEYSTORE_PATH ||
  // stored next to your project root by default
  path.resolve('wallet-device-keys.json.enc')

const PASSWORD =
  process.env.WALLET_KEYSTORE_PASSWORD ||
  // dev‑only default; set WALLET_KEYSTORE_PASSWORD in real envs
  'dev-insecure-password'

function getEncryptionKey(): Buffer {
  // 32‑byte key from password
  return pbkdf2Sync(PASSWORD, 'wallet-device-keys-salt', 100_000, 32, 'sha256')
}

async function readAll(): Promise<StoredKeyFile> {
  try {
    const data = await fs.readFile(KEYS_FILE)
    const key = getEncryptionKey()

    const iv = data.subarray(0, 12)
    const tag = data.subarray(data.length - 16)
    const ciphertext = data.subarray(12, data.length - 16)

    const decipher = createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(tag)
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ])

    const json = JSON.parse(decrypted.toString('utf8')) as StoredKeyFile
    if (!json || typeof json !== 'object' || !json.version || !json.keys) {
      throw new Error('Invalid keystore format')
    }
    return json
  } catch (e: any) {
    if (e?.code === 'ENOENT') {
      // first use: no file yet
      return { version: 1, keys: {} }
    }
    throw e
  }
}

async function writeAll(store: StoredKeyFile): Promise<void> {
  const key = getEncryptionKey()
  const iv = randomBytes(12)

  const plaintext = Buffer.from(JSON.stringify(store), 'utf8')
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const tag = cipher.getAuthTag()

  const out = Buffer.concat([iv, ciphertext, tag])
  await fs.writeFile(KEYS_FILE, out)
}

export async function loadKey(keyId: string): Promise<StoredKey | undefined> {
  const store = await readAll()
  return store.keys[keyId]
}

export async function saveKey(key: StoredKey): Promise<void> {
  const store = await readAll()
  store.keys[key.keyId] = key
  await writeAll(store)
}