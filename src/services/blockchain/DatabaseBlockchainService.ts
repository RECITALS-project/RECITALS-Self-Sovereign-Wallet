import { blockchainDbConnection } from '../../db/index.js'
import { DidRecord } from '../../db/entities/blockchain/DidRecord.js'
import { VerificationMethod } from '../../db/entities/blockchain/VerificationMethod.js'
import { IBlockchainService, DidRecord as IDidRecord, VerificationMethod as IVerificationMethod } from './IBlockchainService.js'

/**
 * Database-based Blockchain Service
 * Simulates blockchain behavior using SQLite database
 * This can be swapped with a real blockchain implementation later
 */
export class DatabaseBlockchainService implements IBlockchainService {
  async registerDid(params: { did: string; controller?: string | null }): Promise<void> {
    const repo = blockchainDbConnection.getRepository(DidRecord)
    
    // Check if DID already exists
    const existing = await repo.findOne({ where: { did: params.did } })
    if (existing) {
      throw new Error(`DID ${params.did} already registered`)
    }

    const didRecord = new DidRecord()
    didRecord.did = params.did
    didRecord.controller = params.controller || null
    didRecord.deactivated = 0
    didRecord.version = 1

    await repo.save(didRecord)
  }

  async getDidRecord(did: string): Promise<IDidRecord | null> {
    const repo = blockchainDbConnection.getRepository(DidRecord)
    const record = await repo.findOne({ where: { did } })
    
    if (!record) return null

    return {
      did: record.did,
      controller: record.controller,
      created_at: record.created_at,
      updated_at: record.updated_at,
      deactivated: record.deactivated,
      version: record.version,
    }
  }

  async isDidActive(did: string): Promise<boolean> {
    const record = await this.getDidRecord(did)
    return record !== null && record.deactivated === 0
  }

  async deactivateDid(did: string): Promise<void> {
    const repo = blockchainDbConnection.getRepository(DidRecord)
    const record = await repo.findOne({ where: { did } })
    
    if (!record) {
      throw new Error(`DID ${did} not found`)
    }

    record.deactivated = 1
    await repo.save(record)
  }

  async updateController(did: string, controller: string | null): Promise<void> {
    const repo = blockchainDbConnection.getRepository(DidRecord)
    const record = await repo.findOne({ where: { did } })
    
    if (!record) {
      throw new Error(`DID ${did} not found`)
    }

    record.controller = controller
    await repo.save(record)
  }

  async incrementVersion(did: string): Promise<number> {
    const repo = blockchainDbConnection.getRepository(DidRecord)
    const record = await repo.findOne({ where: { did } })
    
    if (!record) {
      throw new Error(`DID ${did} not found`)
    }

    record.version += 1
    await repo.save(record)
    return record.version
  }

  async addVerificationMethod(params: {
    did: string
    keyId: string
    keyType: string
    publicKey: string
    controller?: string | null
  }): Promise<void> {
    // Verify DID exists
    const didRecord = await this.getDidRecord(params.did)
    if (!didRecord) {
      throw new Error(`DID ${params.did} not found`)
    }

    const repo = blockchainDbConnection.getRepository(VerificationMethod)
    
    // Check if key_id already exists for this DID
    const existing = await repo.findOne({
      where: { did: params.did, key_id: params.keyId }
    })
    
    if (existing) {
      throw new Error(`Verification method ${params.keyId} already exists for DID ${params.did}`)
    }

    const vm = new VerificationMethod()
    vm.did = params.did
    vm.key_id = params.keyId
    vm.key_type = params.keyType
    vm.public_key = params.publicKey
    vm.controller = params.controller || null
    vm.active = 1

    await repo.save(vm)
  }

  async getVerificationMethods(did: string): Promise<IVerificationMethod[]> {
    const repo = blockchainDbConnection.getRepository(VerificationMethod)
    const methods = await repo.find({
      where: { did, active: 1 },
      order: { added_at: 'ASC' }
    })

      return methods.map((m: VerificationMethod) => ({
      id: m.id,
      did: m.did,
      key_id: m.key_id,
      key_type: m.key_type,
      public_key: m.public_key,
      controller: m.controller,
      active: m.active,
      added_at: m.added_at,
    }))
  }

  async deactivateVerificationMethod(did: string, keyId: string): Promise<void> {
    const repo = blockchainDbConnection.getRepository(VerificationMethod)
    const method = await repo.findOne({
      where: { did, key_id: keyId }
    })

    if (!method) {
      throw new Error(`Verification method ${keyId} not found for DID ${did}`)
    }

    method.active = 0
    await repo.save(method)
  }
}

// Export singleton instance
export const blockchainService = new DatabaseBlockchainService()

