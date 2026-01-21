/**
 * Blockchain Service Interface
 * Abstraction layer for blockchain operations
 * Allows swapping between database simulation and real blockchain
 */
export interface IBlockchainService {
  /**
   * Register a new DID on the blockchain
   */
  registerDid(params: {
    did: string
    controller?: string | null
  }): Promise<void>

  /**
   * Get a DID record from blockchain
   */
  getDidRecord(did: string): Promise<DidRecord | null>

  /**
   * Check if a DID is active (not deactivated)
   */
  isDidActive(did: string): Promise<boolean>

  /**
   * Deactivate a DID (soft delete)
   */
  deactivateDid(did: string): Promise<void>

  /**
   * Update DID controller
   */
  updateController(did: string, controller: string | null): Promise<void>

  /**
   * Increment DID version (for updates)
   */
  incrementVersion(did: string): Promise<number>

  /**
   * Add a verification method to a DID
   */
  addVerificationMethod(params: {
    did: string
    keyId: string
    keyType: string
    publicKey: string
    controller?: string | null
  }): Promise<void>

  /**
   * Get all verification methods for a DID
   */
  getVerificationMethods(did: string): Promise<VerificationMethod[]>

  /**
   * Deactivate a verification method
   */
  deactivateVerificationMethod(did: string, keyId: string): Promise<void>
}

export interface DidRecord {
  did: string
  controller: string | null
  created_at: Date
  updated_at: Date
  deactivated: number
  version: number
}

export interface VerificationMethod {
  id?: number
  did: string
  key_id: string
  key_type: string
  public_key: string
  controller: string | null
  active: number
  added_at: Date
}

