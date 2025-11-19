// Exeucte with node --loader ts-node/esm sideos.ts
// Make sure that "module": "module" in package.json

import { webcrypto as crypto } from 'crypto';

/**
 * Base58 encode for Uint8Array using Bitcoin alphabet.
 * Handles leading zero bytes (encoded as '1').
 */
function base58Encode(buffer: Uint8Array): string {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  // Convert to BigInt
  let value = 0n;
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8n) + BigInt(buffer[i]);
  }

  // Encode to base58
  let result = '';
  while (value > 0n) {
    const mod = Number(value % 58n);
    result = alphabet[mod] + result;
    value = value / 58n;
  }

  // Leading zero bytes are encoded as '1'
  let leadingZeros = 0;
  for (const b of buffer) {
    if (b === 0) leadingZeros++;
    else break;
  }
  result = '1'.repeat(leadingZeros) + result;

  return result || '1';
}

/** Helper: convert Uint8Array to hex string */
function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Main flow */
async function main() {
  // 1) Generate 256 random bits (32 bytes)
  const randomBits = crypto.getRandomValues(new Uint8Array(32)); // 256 bits
  console.log('Random 256 bits (hex):', toHex(randomBits));

  // 2) Create P-256 key pair (namedCurve: 'P-256' == secp256r1)
  // We'll generate an ECDSA key pair; SPKI export of the public key produces DER bytes.
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'ECDSA',
      namedCurve: 'P-256'
    },
    true, // extractable
    ['sign', 'verify'] // key usages
  );
  
  // Export public key in SPKI (DER) format (ArrayBuffer)
  const spkiBuffer = new Uint8Array(await crypto.subtle.exportKey('spki', keyPair.publicKey));
  console.log('Public key (SPKI DER) length (bytes):', spkiBuffer.length);
  // console.log('Public key (SPKI DER hex):', toHex(spkiBuffer));

  // 3) Create SHA-256 hash of the public key (DER/SPKI)
  const digestBuffer = new Uint8Array(await crypto.subtle.digest('SHA-256', spkiBuffer));
  console.log('SHA-256(publicKey DER) (hex):', toHex(digestBuffer));
  console.log('SHA-256(publicKey DER) length (bytes):', digestBuffer.length); // should be 32

  // 4) Base58 encode the hash
  const b58 = base58Encode(digestBuffer);
  console.log('Base58(SHA-256(publicKey DER)):', b58);

  console.log(`DID: did:sideos:v001:${b58}`); 


  // STORE THE PRIVATE KEY

  // // PEM export of public/private for inspection
  // // Convert SPKI to PEM
  // function spkiToPEM(spki: Uint8Array): string {
  //   const b64 = Buffer.from(spki).toString('base64');
  //   const lines = b64.match(/.{1,64}/g) ?? [];
  //   return `-----BEGIN PUBLIC KEY-----\n${lines.join('\n')}\n-----END PUBLIC KEY-----\n`;
  // }
  // console.log('\nPublic key PEM:\n', spkiToPEM(spkiBuffer));
}

main().catch(err => {
  console.error('Error:', err);
  process.exitCode = 1;
});
