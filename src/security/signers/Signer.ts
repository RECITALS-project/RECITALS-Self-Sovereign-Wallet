export interface Signer {
  /**
   * Sign data using the configured key
   * @param data - UTF-8 string payload
   * @returns Signature as string (Veramo-native format)
   */
  sign(data: string): Promise<string>

  /**
   * Retrieve the public key in JWK format
   */
  getPublicKey(): Promise<JsonWebKey>

  /**
   * Get the Key ID (kid)
   */
  getKeyId(): string
}
