// Execute with: node --loader ts-node/esm sideos.ts

import { webcrypto as crypto } from "crypto";
import { exportSPKI, importJWK } from "jose";
import type { JWK } from "jose";

// Ensure global crypto is available for libraries (like jose) that expect WebCrypto
// at globalThis.crypto in a Node environment.
if (!(globalThis as any).crypto) {
  ;(globalThis as any).crypto = crypto as unknown as Crypto
}

/**
 * Base58 encode for Uint8Array using Bitcoin alphabet.
 */
function base58Encode(buffer: Uint8Array): string {
  const alphabet =
    "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

  let value = 0n;
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8n) + BigInt(buffer[i]);
  }

  let result = "";
  while (value > 0n) {
    const mod = Number(value % 58n);
    result = alphabet[mod] + result;
    value = value / 58n;
  }

  // Leading zero bytes → "1"
  let leadingZeros = 0;
  for (const b of buffer) {
    if (b === 0) leadingZeros++;
    else break;
  }
  return "1".repeat(leadingZeros) + (result || "1");
}

/** Uint8Array → hex string */
function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Convert DER → PEM with header/footer */
function derToPEM(der: Uint8Array, type: "PUBLIC KEY" | "PRIVATE KEY") {
  const b64 = Buffer.from(der).toString("base64");
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${type}-----\n${lines.join("\n")}\n-----END ${type}-----\n`;
}

export async function generateSideosDid() {
  // 1 Generate random bits
  const randomBits = crypto.getRandomValues(new Uint8Array(32));
  console.log("Random 256 bits (hex):", toHex(randomBits));

  // 2 Generate ECDSA P-256 key pair
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );

  // Export Public Key (SPKI)
  const spki = new Uint8Array(
    await crypto.subtle.exportKey("spki", keyPair.publicKey)
  );

  // 3 Hash public key
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", spki)
  );

  // 4 Base58 encode digest → DID
  const b58 = base58Encode(digest);
  const didValue = `did:sideos:v001:${b58}`;

  // Export private key (PKCS#8)
  const pkcs8 = new Uint8Array(
    await crypto.subtle.exportKey("pkcs8", keyPair.privateKey)
  );

  // Convert to PEM
  const publicPEM = derToPEM(spki, "PUBLIC KEY");
  const privatePEM = derToPEM(pkcs8, "PRIVATE KEY");

  return { didValue, publicPEM, privatePEM };
}

function pemToDer(pem: string): Uint8Array {
  const b64 = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, "")
    .replace(/-----END PUBLIC KEY-----/g, "")
    .replace(/\s+/g, "");
  return new Uint8Array(Buffer.from(b64, "base64"));
}

export async function createSideosDidFromPublicKeyJwk(publicJwk: JWK) {
  if (publicJwk.kty !== 'EC') {
    throw new Error('Unsupported JWK type for Sideos DID')
  }
  const publicKey = await importJWK(publicJwk, "ES256")
  const spkiPem = await exportSPKI(publicKey as CryptoKey);
  const spkiDer = pemToDer(spkiPem);

  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", spkiDer)
  );
  const b58 = base58Encode(digest);
  return `did:sideos:v001:${b58}`;
}
