# Cross-Platform Wallet: Private Key Storage (HSM / TEE)

This document describes how to implement the **standard solution** for private key security in a cross-platform self-sovereign wallet: keys stay on the **client device**, using **platform-specific secure storage** and **TEE** where available.

## Architecture overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│  Wallet client (cross-platform)                                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                       │
│  │   Web      │  │   iOS       │  │  Android    │  (optional: Desktop)   │
│  │ WebCrypto  │  │ Secure      │  │ Android     │                       │
│  │ + storage  │  │ Enclave /   │  │ Keystore    │                       │
│  │            │  │ Keychain    │  │ (StrongBox) │                       │
│  └─────┬──────┘  └──────┬──────┘  └──────┬──────┘                       │
│        │                │                │                               │
│        └────────────────┼────────────────┘                               │
│                          │                                                │
│              Cross-platform interface:                                    │
│              - createKey() / getOrCreateKey()                            │
│              - sign(data) → signature                                     │
│              - getPublicKeyJwk() → JWK                                    │
│              - (optional) exportPublicKeyForDid()                         │
└──────────────────────────┼──────────────────────────────────────────────┘
                            │
                            │  Signed VP / JWT only (private key never sent)
                            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  Backend (this repo: holder/issuer/verifier)                             │
│  - Does NOT store holder’s private key                                   │
│  - Stores metadata, VCs (encrypted or by reference), challenge state    │
│  - Receives signed VP from client; verifies and forwards                  │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Private key:** Generated and stored only on the client, in platform secure storage / TEE.
- **Backend:** Never sees the holder’s private key; it receives already-signed JWTs (e.g. VP) and optionally stores public keys / DIDs for routing.

---

## Platform-specific implementation

### 1. Web (browser)

**Mechanism:** Web Crypto API + secure key storage. No real TEE; security comes from origin isolation and non-exportable keys.

| Step | How |
|------|-----|
| Key generation | `crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify'])` |
| Storage | Keep `CryptoKey` in memory for the session; or use a **non-exportable** key and store a wrapped key in IndexedDB (key derived from user password or hardware-backed WebAuthn). |
| Signing | `crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, data)`; then encode as base64url for JWT. |
| DID | Derive DID (e.g. `did:key:...` or your `did:sideos:...`) from the public JWK. |

**Best practice:** Prefer **non-exportable** keys; use **WebAuthn** for high-assurance sign-in or as a second factor; run only in **secure contexts** (HTTPS).

A minimal **web reference implementation** lives in `src/wallet-client/webCryptoSigner.ts` (interface only + Web example pattern).

---

### 2. iOS (native / hybrid)

**Mechanism:** Secure Enclave + Keychain (when key is marked for Secure Enclave).

| Step | How |
|------|-----|
| Key generation | Use **Security.framework**: `SecKeyCreateRandomKey` with `kSecAttrTokenIDSecureEnclave` so the key is created and stored in the Secure Enclave. |
| Storage | Key stays in Keychain; access controlled by `kSecAccessControl` (e.g. biometrics, device-only). |
| Signing | `SecKeyCreateSignature` with `kSecKeyAlgorithmECDSASignatureMessageX962SHA256` (or equivalent for P-256). |
| DID | Derive from public key obtained via `SecKeyCopyPublicKey` and export as JWK. |

**Cross-platform:** Expose this from a **native module** (Swift) to your cross-platform layer (React Native, Flutter, Capacitor, etc.) so the same wallet logic calls “createKey / sign / getPublicKey” regardless of platform.

---

### 3. Android (native / hybrid)

**Mechanism:** Android Keystore (optionally StrongBox when available).

| Step | How |
|------|-----|
| Key generation | `KeyPairGenerator.getInstance("EC", "AndroidKeyStore")` with `KeyGenParameterSpec` (e.g. EC curve, `setDigests(SHA256)`). Use `setIsStrongBoxBacked(true)` on supported devices for stronger TEE. |
| Storage | Key is in Android Keystore; never exported. |
| Signing | `Signature.getInstance("SHA256withECDSA")` with the private key; then encode for JWT (e.g. raw R||S or ASN.1 → compact). |
| DID | Derive from public key (X.509 or JWK) for DID. |

**Cross-platform:** Expose via **native module** (Kotlin/Java) or a plugin (Capacitor, React Native) so the same interface is used from shared JS/TS.

---

### 4. Desktop (Electron / Tauri)

- **Windows:** Use **TPM** + Windows CNG or a library that uses TPM for key storage/signing when available.
- **macOS:** Same as iOS (Secure Enclave / Keychain) if on Apple Silicon; otherwise Keychain only.
- **Linux:** Use **libsecret** or a TPM-backed store if required.

Expose via the same **createKey / sign / getPublicKey** interface from your desktop shell.

---

## Shared interface (cross-platform contract)

All platforms should implement the same logical contract so wallet logic is platform-agnostic:

```ts
// Conceptual interface (implement per platform)
interface DeviceKeySigner {
  /** Create or get a key for the given keyId (e.g. DID fragment). Key stays in TEE/secure storage. */
  getOrCreateKey(keyId: string): Promise<void>

  /** Sign raw payload (e.g. JWT signing input). Returns base64url-encoded signature. */
  sign(keyId: string, data: Uint8Array | string): Promise<string>

  /** Public key as JWK for DID / verification. */
  getPublicKeyJwk(keyId: string): Promise<JsonWebKey>
}
```

- **Web:** Implement with WebCrypto; keyId can map to a slot or a stored key handle.
- **iOS/Android:** keyId maps to an alias/label in Keychain/Keystore; implementation uses native APIs above.

---

## Backend changes (this repo)

To support **client-held keys** while keeping the rest of the system:

1. **Holder service**
   - **Option A (thin backend):** Backend does not create or store the holder’s key. It only:
     - Stores VCs (by reference or encrypted with a key the client provides).
     - Receives a **signed VP** from the client and forwards it to the verifier (or returns it to the client to submit).
   - **Option B (hybrid):** Backend still has a “default” server-side holder for backward compatibility; add a **new flow** where the client sends a signed VP and the backend treats it as “holder-presented” (no backend signing).

2. **APIs**
   - **POST /present-vc** (legacy): backend signs the VP with the holder key it stores.
   - **POST /submit-vp** (recommended): Accept a **pre-signed VP JWT** from the client; validate structure; return or forward. Private key never touches the server. See `src/security/README.md` for the split between server-side (issuer) and client-side (holder) signing.

3. **DID registration**
   - Client (or backend on behalf of client) registers the DID with the **public key** derived from the device key. Key generation and DID creation can be done on the client; backend only needs to accept “register this DID + public key” if you centralise registration.

---

## Summary

| Platform | Storage / TEE | Implementation |
|----------|----------------|-----------------|
| Web | No TEE; WebCrypto + non-exportable key, optional WebAuthn | `crypto.subtle` + IndexedDB or session |
| iOS | Secure Enclave + Keychain | Security.framework, native module |
| Android | Android Keystore (StrongBox optional) | KeyPairGenerator + Signature, native module |
| Desktop | TPM / Keychain / libsecret | Platform-specific native or Electron/Tauri |

Implement the same **DeviceKeySigner** (or equivalent) on each platform; keep private keys only on the device and send only signed JWTs to the backend. That is the standard cross-platform approach for HSM/TEE-style key security in a self-sovereign wallet.
