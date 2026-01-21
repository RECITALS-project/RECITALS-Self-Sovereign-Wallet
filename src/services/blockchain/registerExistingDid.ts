import { dbConnection } from '../../db/index.js'
import { Key } from '../../db/entities/Key.js'
import { blockchainService } from './DatabaseBlockchainService.js'

/**
 * Registers an existing DID to the blockchain if it's not already registered.
 * This is useful for migrating DIDs created before blockchain integration.
 * 
 * @param didValue - The DID value to register
 * @returns Promise<boolean> - true if registered (or already exists), false if key not found
 */
export async function ensureDidRegisteredOnBlockchain(didValue: string): Promise<boolean> {
  try {
    // Check if DID is already registered
    const existingRecord = await blockchainService.getDidRecord(didValue)
    if (existingRecord && existingRecord.deactivated === 0) {
      // Check if verification methods exist
      const vms = await blockchainService.getVerificationMethods(didValue)
      if (vms.length > 0) {
        console.log(`✅ DID ${didValue} already registered on blockchain`)
        return true
      }
    }

    // Find the private key for this DID
    const keyRepo = dbConnection.getRepository(Key)
    const keyRecord = await keyRepo.findOneBy({ did: didValue })
    
    if (!keyRecord) {
      console.warn(`⚠️  No private key found for DID ${didValue}, cannot register on blockchain`)
      return false
    }

    // Extract public key from private JWK
    const privateJwk = JSON.parse(keyRecord.private_jwk)
    
    // For ECDSA keys, the public key is the x and y coordinates
    const publicJwk = {
      kty: privateJwk.kty,
      crv: privateJwk.crv,
      x: privateJwk.x,
      y: privateJwk.y,
      alg: privateJwk.alg || 'ES256',
      use: privateJwk.use || 'sig',
    }

    // Register DID on blockchain (if not already registered)
    if (!existingRecord) {
      try {
        await blockchainService.registerDid({
          did: didValue,
          controller: null,
        })
        console.log(`✅ Registered DID ${didValue} on blockchain`)
      } catch (err: any) {
        // If DID already exists, that's okay
        if (err.message?.includes('already registered')) {
          console.log(`ℹ️  DID ${didValue} already registered on blockchain`)
        } else {
          throw err
        }
      }
    }

    // Add verification method (if not already exists)
    try {
      await blockchainService.addVerificationMethod({
        did: didValue,
        keyId: privateJwk.kid || 'key-1',
        keyType: 'JsonWebKey2020',
        publicKey: JSON.stringify(publicJwk),
        controller: didValue,
      })
      console.log(`✅ Added verification method for DID ${didValue} on blockchain`)
    } catch (err: any) {
      // If verification method already exists, that's okay
      if (err.message?.includes('already exists')) {
        console.log(`ℹ️  Verification method already exists for DID ${didValue}`)
      } else {
        throw err
      }
    }

    return true
  } catch (err) {
    console.error(`❌ Failed to register DID ${didValue} on blockchain:`, err)
    throw err
  }
}

