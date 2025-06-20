import { createAgent } from '@veramo/core'
import { agentPlugins } from './plugins'
import {
  IDIDManager,
  IKeyManager,
  IDataStore,
  IDataStoreORM,
  ICredentialPlugin,
  IResolver,
} from '@veramo/core'

export const agent = createAgent<
  IDIDManager & IKeyManager & IDataStore & IDataStoreORM & ICredentialPlugin & IResolver
>({
  plugins: agentPlugins,
})
