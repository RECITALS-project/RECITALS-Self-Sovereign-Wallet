import { webcrypto } from 'crypto'
;(globalThis as any).crypto ??= webcrypto as any

import { WebCryptoSigner } from '../src/wallet-client/WebCryptoSigner.js'

const signer = new WebCryptoSigner()
const keyId = 'holder-key-1'

;(async () => {
  try {
    console.log('Getting/creating device key:', keyId)
    await signer.getOrCreateKey(keyId)
    const jwk = await signer.getPublicKeyJwk(keyId)
    console.log('Device public JWK:')
    console.log(JSON.stringify(jwk, null, 2))
  } catch (e) {
    console.error('Error in print-holder-key:', e)
  }
})()