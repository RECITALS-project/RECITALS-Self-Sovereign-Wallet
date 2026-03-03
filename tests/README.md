# API and workflow tests

These tests call the **live HTTP APIs** of the four services. They are integration/API tests, not pure unit tests.

## How to read results

- **Success (expect 2xx)** – The API is supposed to return 200/201 and a valid body. If the test **passes**, the API behaved correctly.
- **Validation / protective (expect 4xx)** – The API is supposed to reject bad input and return 400/401/404. If the test **passes**, the protective rule worked (e.g. missing field → 400, unknown policy → 404).
- **Wallet workflow** – End-to-end success path; each step expects 2xx unless the service returns 404/500 (e.g. issuer not found).

## Prerequisites

Start all four services before running tests:

- **Shared** (port 3000): `npm run start:shared`
- **Holder** (port 3001): `npm run start:holder`
- **Issuer** (port 3002): `npm run start:issuer`
- **Verifier** (port 3003): `npm run start:verifier`

Use separate terminals or run them in the background. Ensure migrations have been run (`npm run migrate`, `npm run migrate:blockchain`) and the shared service has started first so the DB exists.

## Run tests

```bash
npm run test
```

Or watch mode:

```bash
npm run test:watch
```

## Environment (optional)

Override base URLs if services run elsewhere:

- `SHARED_URL` (default: http://localhost:3000)
- `HOLDER_URL` (default: http://localhost:3001)
- `ISSUER_URL` (default: http://localhost:3002)
- `VERIFIER_URL` (default: http://localhost:3003)

## Test files

| File | Success (2xx) | Validation / protective (4xx) |
|------|----------------|-------------------------------|
| `shared-api.test.ts` | GET/POST participants, GET/POST DIDs | POST /dids with unknown participant → 404 |
| `holder-api.test.ts` | GET/POST list-vcs | request-vc/present-vc/delete-vc missing or invalid body → 400 |
| `issuer-api.test.ts` | POST /issue-vc → 201 + JWT | missing type/subjectData/issuerAlias → 400 |
| `verifier-api.test.ts` | POST /request → 200 + challenge/domain | missing policyName → 400, unknown policy → 404, verify invalid → 400/401 |
| `wallet-workflow.test.ts` | Full flow: setup → request VC → list → present → verify (all 2xx where applicable) | — |
