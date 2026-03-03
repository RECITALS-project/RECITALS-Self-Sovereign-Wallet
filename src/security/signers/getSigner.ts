import type { TAgent, IKeyManager } from '@veramo/core'
import { Signer } from './Signer.js'
import { LocalSigner } from './LocalSigner.js'

/**
 * Signer Factory
 * 
 * Creates the appropriate Signer implementation based on configuration.
 * This factory pattern allows switching between different signing backends
 * without changing the rest of the codebase.
 * 
 * CURRENT: Uses LocalSigner (Veramo KeyManager with encrypted SQLite)
 * FUTURE: Will support HSMSigner when USE_HSM=true
 * 
 * @param agent - Your existing Veramo agent instance (from src/agent/index.ts)
 * @param kid - Key ID returned by keyManagerCreate() or generateSigningKey()
 * @returns Configured Signer instance
 * 
 * @throws Error if HSM mode is requested (not yet implemented)
 * 
 * Environment Variables:
 * - USE_HSM: Set to 'true' to use HSM (future implementation)
 * - KMS_SECRET_KEY: Already configured in your .env for encryption
 */
export function getSigner(
  agent: TAgent<IKeyManager>,
  kid: string
): Signer {
  const useHsm = process.env.USE_HSM === 'true'

  if (useHsm) {
    throw new Error(
      'HSM signer not implemented yet. ' +
      'Set USE_HSM=false or remove the environment variable to use local signing.'
    )
  }

  // Default: Use Veramo's KeyManager with encrypted local storage
  return new LocalSigner(agent, kid)
}