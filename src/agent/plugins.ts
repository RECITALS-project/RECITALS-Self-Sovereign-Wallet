import { KeyManager } from '@veramo/key-manager'
import { KeyManagementSystem, SecretBox } from '@veramo/kms-local'
import { DIDManager } from '@veramo/did-manager'
import { KeyDIDProvider, getDidKeyResolver } from '@veramo/did-provider-key'
import { DIDResolverPlugin } from '@veramo/did-resolver'
import {
  KeyStore,
  DIDStore,
  PrivateKeyStore,
  DataStore,
  DataStoreORM
} from '@veramo/data-store'
import { Resolver } from 'did-resolver'
import { dbConnection } from '../db/index'
import { CredentialPlugin } from '@veramo/credential-w3c'
import 'dotenv/config'

const kmsSecretKey = process.env.KMS_SECRET_KEY!
const secretBox = new SecretBox(kmsSecretKey)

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
    defaultProvider: 'did:key',
    providers: {
      'did:key': new KeyDIDProvider({ defaultKms: 'local' }),
    },
  }),
  new DIDResolverPlugin({
    resolver: new Resolver({
      ...getDidKeyResolver(),
    }),
  }),
  new CredentialPlugin(),
  new DataStore(dbConnection),
  new DataStoreORM(dbConnection),
]
