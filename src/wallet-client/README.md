# Cross-Platform Wallet Client (Key Storage / TEE)

This folder holds the **contract** and **reference implementations** for device-held private keys in a cross-platform wallet.

- **`DeviceKeySigner.ts`** – Interface that every platform (web, iOS, Android) must implement so the same wallet logic can run everywhere.
- **`WebCryptoSigner.ts`** – Web implementation using the Web Crypto API (browser or Node with `crypto.subtle`).

The **backend** (holder/issuer/verifier in this repo) does not use these classes directly. They are for your **wallet client** (web app, React Native, Flutter, etc.). The client implements `DeviceKeySigner` for the current platform, signs VPs locally, and sends only the signed JWT to the backend.

Full design and platform notes: **`docs/CROSS_PLATFORM_WALLET_KEYS.md`**.

## iOS / Android

Implement `DeviceKeySigner` in native code and expose it to your JS/TS layer:

- **iOS:** Security.framework, Secure Enclave, Keychain (see doc).
- **Android:** Android Keystore (and StrongBox when available) (see doc).

Then the same TypeScript wallet logic can call `getOrCreateKey`, `sign`, and `getPublicKeyJwk` regardless of platform.
