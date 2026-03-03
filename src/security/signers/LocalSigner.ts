import type { TAgent, IKeyManager } from '@veramo/core'
import type { Signer } from './Signer.js'
import { dbConnection } from '../../db/index.js'
import { DidKey } from '../../db/entities/Key.js'
import { p256 } from '@noble/curves/p256'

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
    const keyRepo = dbConnection.getRepository(DidKey)
    const keyRecord = await keyRepo.findOneBy({ key_ref: this.kid })
    if (keyRecord?.public_jwk) {
      return JSON.parse(keyRecord.public_jwk) as JsonWebKey
    }

    const key = await this.agent.keyManagerGet({ kid: this.kid })
    if (key.meta?.publicKeyJwk) {
      return key.meta.publicKeyJwk as JsonWebKey
    }

    if (!key.publicKeyHex) {
      throw new Error(`Public key not available for key ${this.kid}`)
    }

    const publicKeyBytes = p256.ProjectivePoint
      .fromHex(key.publicKeyHex)
      .toRawBytes(false)
    const x = Buffer.from(publicKeyBytes.slice(1, 33)).toString('base64url')
    const y = Buffer.from(publicKeyBytes.slice(33, 65)).toString('base64url')

    return {
      kty: 'EC',
      crv: 'P-256',
      x,
      y,
      alg: 'ES256',
      use: 'sig',
    } as JsonWebKey
  }

  getKeyId(): string {
    return this.kid
  }
}
