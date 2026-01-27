import type { TAgent, IKeyManager } from '@veramo/core'
import type { Signer } from './Signer.js'

export class LocalSigner implements Signer {
  private agent: TAgent<IKeyManager>
  private kid: string

  constructor(agent: TAgent<IKeyManager>, kid: string) {
    this.agent = agent
    this.kid = kid
  }

  /**
   * Veramo-native signing
   * Veramo expects STRING and returns STRING
   */
  async sign(data: string): Promise<string> {
    const signature = await this.agent.keyManagerSign({
      keyRef: this.kid,
      data,
      algorithm: 'ES256',
    })

    return signature
  }

  async getPublicKey(): Promise<JsonWebKey> {
    const key = await this.agent.keyManagerGet({ kid: this.kid })

    if (!key.meta?.publicKeyJwk) {
      throw new Error(`Public JWK not found for key ${this.kid}`)
    }

    return key.meta.publicKeyJwk as JsonWebKey
  }

  getKeyId(): string {
    return this.kid
  }
}
