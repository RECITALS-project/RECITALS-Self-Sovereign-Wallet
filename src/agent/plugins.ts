// agent/plugins.ts
import { KeyManager } from '@veramo/key-manager'
import { KeyManagementSystem, SecretBox } from '@veramo/kms-local'
import { DIDManager } from '@veramo/did-manager'
import { DIDResolverPlugin } from '@veramo/did-resolver'
import { CredentialPlugin } from '@veramo/credential-w3c'
import { Resolver } from 'did-resolver'
import { getRecitalsDidResolver } 
import { KeyStore, DIDStore, PrivateKeyStore, DataStore, DataStoreORM } from '@veramo/data-store'
import { dbConnection } 
import 'dotenv/config'

// Require KMS secret in production
if (process.env.NODE_ENV === 'production' && !process.env.KMS_SECRET_KEY) {
  throw new Error('KMS_SECRET_KEY environment variable is required in production')
}

const kmsSecretKey = process.env.KMS_SECRET_KEY || 'default_secret'

// Add warning in development
if (process.env.NODE_ENV !== 'production' && kmsSecretKey === 'default_secret') {
  console.warn('⚠️  WARNING: Using default KMS secret in development. Set KMS_SECRET_KEY for production!')
}

const secretBox = new SecretBox(kmsSecretKey)
// TODO: Replace local KMS with HSM/TEE-backed Key Management System in production
// Private keys must never be exportable or accessible outside secure hardware


export const agentPlugins = [
  new KeyManager({
    store: new KeyStore(dbConnection),
    kms: {
      local: new KeyManagementSystem(
        new PrivateKeyStore(dbConnection, secretBox)
      ),
    },
  }),
  new DIDManager({
    store: new DIDStore(dbConnection),
    defaultProvider: 'did:recitals',
    providers: {
      'did:recitals': {
        createIdentifier: async () => {
          throw new Error('Use /create-did route for custom creation')
        },
        updateIdentifier: async () => {
          throw new Error('Not supported')
        },
        deleteIdentifier: async () => {
          throw new Error('Not supported')
        },
        addKey: async () => {
          throw new Error('Not supported')
        },
        removeKey: async () => {
          throw new Error('Not supported')
        },
        addService: async () => {
          throw new Error('Not supported')
        },
        removeService: async () => {
          throw new Error('Not supported')
        },
      },
    },
  }),
  new DIDResolverPlugin({
    resolver: new Resolver({
      ...getRecitalsDidResolver(),
    }),
  }),
  new CredentialPlugin(),
  new DataStore(dbConnection),
  new DataStoreORM(dbConnection),
]
