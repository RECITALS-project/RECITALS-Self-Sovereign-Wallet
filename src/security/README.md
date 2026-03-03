# Server-side signing (`src/security`)

This module provides **server-side signing** for keys held by the backend. It is **not** used for the holder’s key in the standard self-sovereign model.

## Who uses it

| Role    | Key location        | Signing                    | Uses `src/security`? |
|---------|---------------------|----------------------------|----------------------|
| **Issuer**  | Server (Veramo KMS / future HSM) | Server signs VCs when issuing | **Yes**              |
| **Holder**  | Client device (TEE / WebCrypto)  | Client signs VPs; key never on server | **No** (use `submit-vp` with client-signed VP) |

- **Issuer:** The issuer is an organization; its signing key lives on the issuer service (or its HSM). Issuer routes (e.g. `issueVc`) use `jwtSigner` → `getSigner()` → `LocalSigner` (or a future HSM signer) to sign Verifiable Credentials. So **issuer** depends on this module.
- **Holder:** In the standard approach (see [CROSS_PLATFORM_WALLET_KEYS.md](../../docs/CROSS_PLATFORM_WALLET_KEYS.md)), the holder’s key stays on the device. The client signs the VP with `DeviceKeySigner` / `WebCryptoSigner` and sends the signed JWT to the backend. The holder service should accept that via **POST /submit-vp** and must not sign as the holder. The legacy **POST /present-vc** (server-side signing) is for backward compatibility only; the recommended flow is client-signed VP via **/submit-vp**.

## Contents

- **`Signer`** – Interface for signing (e.g. `sign(data)`, `getPublicKey()`).
- **`LocalSigner`** – Uses Veramo’s KeyManager (e.g. SQLite-backed) for dev/local.
- **`getSigner.ts`** – Factory: returns `LocalSigner` (or future HSM signer when `USE_HSM=true`).

Used by: **`src/services/jwtSigner.ts`** (which is used only by the **issuer** for VC signing when holder uses client-signed VP; issuer always needs it).

## Summary

- **Keep `src/security`** for **issuer** (and any other server-held keys).
- **Holder** should use client-side signing and **POST /submit-vp**; no holder key in this module.
