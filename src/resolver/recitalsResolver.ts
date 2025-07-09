// src/resolvers/recitalsResolver.ts
import axios from 'axios'
import { DIDResolutionResult } from 'did-resolver'

export function getRecitalsDidResolver(): Record<string, (did: string) => Promise<DIDResolutionResult>> {
  return {
    'did:recitals': async (did: string): Promise<DIDResolutionResult> => {
      try {
        const response = await axios.get(`http://localhost:3000/did/${did}`)
        const { publicKeyJwk } = response.data

        const didDocument = {
          '@context': 'https://www.w3.org/ns/did/v1',
          id: did,
          verificationMethod: [
            {
              id: `${did}#key-1`,
              type: 'JsonWebKey2020',
              controller: did,
              publicKeyJwk,
            },
          ],
          authentication: [`${did}#key-1`],
          assertionMethod: [`${did}#key-1`],
        }

        return {
          didDocument,
          didDocumentMetadata: {},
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
    },
  }
}
