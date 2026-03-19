/**
 * Minimal DeviceKeySigner contract for the browser demo.
 * Mirrors the main project's interface but lives in this project only.
 */
export interface DeviceKeySigner {
  /** Ensure a key exists for keyId; create it if not. */
  getOrCreateKey(keyId: string): Promise<void>

  /** Sign data (e.g. JWT signing input). Returns base64url signature. */
  sign(keyId: string, data: Uint8Array | string): Promise<string>

  /** Public key as JWK for DID / verification. */
  getPublicKeyJwk(keyId: string): Promise<JsonWebKey>
}

