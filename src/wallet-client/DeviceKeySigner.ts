/**
 * Cross-platform contract for device-held keys (TEE / secure storage).
 * Implement this on Web (WebCrypto), iOS (Secure Enclave), Android (Keystore).
 * Private key never leaves the device.
 */
export interface DeviceKeySigner {
  /** Ensure a key exists for keyId; create in TEE/secure storage if not. */
  getOrCreateKey(keyId: string): Promise<void>

  /** Sign data (e.g. JWT signing input). Returns base64url signature. */
  sign(keyId: string, data: Uint8Array | string): Promise<string>

  /** Public key as JWK for DID / verification. */
  getPublicKeyJwk(keyId: string): Promise<JsonWebKey>
}
