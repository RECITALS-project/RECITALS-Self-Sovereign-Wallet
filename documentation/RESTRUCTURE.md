# Codebase restructure

## Done

### 1. Database and migrations under `src/db/`

- **Migrations** are now under `src/db/`:
  - `src/db/migrations/*.ts` – application DB migrations
  - `src/db/migrations/blockchain/*.ts` – blockchain DB migrations
- **Config** in `src/db/index.ts` uses:
  - `__dirname + '/migrations/*.{ts,js}'`
  - `__dirname + '/migrations/blockchain/*.{ts,js}'`
- The old `src/migrations/` and `src/migrations/blockchain/` folders were removed.

So all DB-related code (entities, initialize, runMigrations, runBlockchainMigrations, migrations) now lives under **`src/db/`**.

### 2. Test reports under `tests/`

- **Vitest** is configured in `vitest.config.ts` to write the JUnit report to **`tests/reports/junit.xml`**.
- Ensure the directory exists (e.g. `mkdir -p tests/reports` or add it to your CI); Vitest may create it when the report is written.

---

## Recommended next steps (not applied)

### 1. Put HTTP services under `src/services/`

Move the four deployable apps into a single **services** folder:

- `src/shared` → `src/services/shared`
- `src/holder` → `src/services/holder`
- `src/issuer` → `src/services/issuer`
- `src/verifier` → `src/services/verifier`

Keep existing `src/services/` logic (e.g. `blockchain/`, `jwtSigner.ts`, `schemaValidator.ts`) where it is; you will have:

- `src/services/shared/`, `holder/`, `issuer/`, `verifier/` (apps)
- `src/services/blockchain/`, `jwtSigner.ts`, `schemaValidator.ts` (shared logic)

**Import updates after the move:**

- In **`src/services/shared/`**, **`holder/`**, **`issuer/`**, **`verifier/`**:
  - `../db/...` → `../../db/...`
  - `../agent/...` → `../../agent/...`
  - `../security/...` → `../../security/...`
  - `../resolver/...` → `../../resolver/...`
  - `../didMethods/...` → `../../didMethods/...`
  - `../../services/blockchain/...` → `../blockchain/...`
  - `../../services/jwtSigner...` → `../jwtSigner...`
  - `../../services/schemaValidator...` → `../schemaValidator...`
- In **`src/agent/`**, **`src/security/`**, **`src/resolver/`**, **`src/services/blockchain/`**, **`src/services/jwtSigner.ts`**:
  - Any path that pointed at `../shared/...` or `../holder/...` etc. should now point at `../services/shared/...`, `../services/holder/...`, etc., only if they import from those apps (unlikely; they are usually used by the apps, not the other way around).
- **`package.json`** scripts:
  - `start:shared` → `src/services/shared/index.ts`
  - `start:holder` → `src/services/holder/index.ts`
  - `start:issuer` → `src/services/issuer/index.ts`
  - `start:verifier` → `src/services/verifier/index.ts`
- **Tests** in `tests/` that call the APIs by URL do not need code changes; only script/entry paths change.

### 2. Optional: move `reports/` into `tests/`

- If you still have a top-level **`reports/`** folder, you can move it to **`tests/reports/`** and point any CI or tooling (e.g. JUnit path) to `tests/reports/junit.xml` (already set in `vitest.config.ts`).

---

## Current layout (after migrations + vitest change)

- **`src/db/`** – entities, migrations, initialize, runMigrations, runBlockchainMigrations  
- **`src/agent/`** – Veramo agent  
- **`src/security/`** – server-side signer (issuer)  
- **`src/services/`** – blockchain, jwtSigner, schemaValidator  
- **`src/shared/`**, **`src/holder/`**, **`src/issuer/`**, **`src/verifier/`** – HTTP apps (candidates to move under `src/services/`)  
- **`src/resolver/`**, **`src/didMethods/`**, **`src/wallet-client/`**, **`src/issuer/schemas/`** – as-is  
- **`tests/`** – test files; **`tests/reports/junit.xml`** – JUnit output (when Vitest runs)
