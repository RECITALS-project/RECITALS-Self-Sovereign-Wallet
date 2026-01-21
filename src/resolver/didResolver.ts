// src/resolver/didResolver.ts
// DID resolver for did:sideos and did:recitals methods
// Both methods use the same blockchain-based resolution
import { DIDResolutionResult } from 'did-resolver'
import { blockchainService } from '../services/blockchain/DatabaseBlockchainService.js'

export function getDidResolver(): Record<string, (did: string) => Promise<DIDResolutionResult>> {
  // Shared resolver logic for both sideos and recitals methods
  // Both use the same blockchain-based resolution
  const resolveDid = async (did: string): Promise<DIDResolutionResult> => {
    try {
      // ✅ Resolve from blockchain (public data)
      const didRecord = await blockchainService.getDidRecord(did)
      
      if (!didRecord || didRecord.deactivated === 1) {
        return {
          didDocument: null,
          didDocumentMetadata: {},
          didResolutionMetadata: {
            error: 'notFound',
            message: `DID ${did} not found or deactivated`,
          },
        }
      }

      // Get verification methods from blockchain
      const verificationMethods = await blockchainService.getVerificationMethods(did)

      // Build DID Document
      const verificationMethodArray = verificationMethods.map(vm => {
        const publicKeyJwk = JSON.parse(vm.public_key)
        return {
          id: `${did}#${vm.key_id}`,
          type: vm.key_type,
          controller: vm.controller || did,
          publicKeyJwk,
        }
      })

      const didDocument = {
        '@context': 'https://www.w3.org/ns/did/v1',
        id: did,
        controller: didRecord.controller || did,
        verificationMethod: verificationMethodArray,
        authentication: verificationMethodArray.map(vm => vm.id),
        assertionMethod: verificationMethodArray.map(vm => vm.id),
      }

      return {
        didDocument,
        didDocumentMetadata: {
          created: didRecord.created_at.toISOString(),
          updated: didRecord.updated_at.toISOString(),
          versionId: String(didRecord.version),
        },
        didResolutionMetadata: { contentType: 'application/did+json' },
      }
    } catch (error) {
      return {
        didDocument: null,
        didDocumentMetadata: {},
        didResolutionMetadata: {
          error: 'notFound',
          message: `Failed to resolve DID: ${(error as Error).message}`,
        },
      }
    }
  }

  return {
    'sideos': resolveDid,  // Primary method in use
    'recitals': resolveDid,  // Kept for backward compatibility
  }
}

// Backward compatibility: export old function name
export const getRecitalsDidResolver = getDidResolver

