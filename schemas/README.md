# API request body JSON Schemas

JSON Schema definitions for **expected inputs** (request bodies) of the RECITALS Veramo services. All request bodies are JSON over HTTP.

Schema files follow draft [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/schema). Each file corresponds to one or two API operations.

## By service

### Shared (participants, DIDs, DID documents) — default port 3000

| Method | Path | Schema file |
|--------|------|-------------|
| POST | `/participants` | `ParticipantCreate.schema.json` |
| PATCH | `/participants/{id}` | `ParticipantUpdate.schema.json` |
| POST | `/dids` | `CreateDidRequest.schema.json` |
| PATCH | `/dids/{id}` | `DidUpdate.schema.json` |
| POST | `/did-documents` | `DidDocument.schema.json` |
| PATCH | `/did-documents/{id}` | `DidDocument.schema.json` |

### Holder (self-sovereign wallet) — port 3001

| Method | Path | Schema file |
|--------|------|-------------|
| POST | `/request-vc` | `RequestVcRequest.schema.json` |
| POST | `/list-vcs` | `ListVcsQuery.schema.json` (optional body) |
| POST | `/present-vc` | `PresentVcRequest.schema.json` |
| DELETE | `/delete-vc` | `DeleteVcRequest.schema.json` |

### Issuer — port 3002

| Method | Path | Schema file |
|--------|------|-------------|
| POST | `/issue-vc` | `IssueVcRequest.schema.json` |

### Verifier — port 3003

| Method | Path | Schema file |
|--------|------|-------------|
| POST | `/request` | `PresentationRequest.schema.json` |
| POST | `/verify` | `VerifyPresentationRequest.schema.json` |

## File list (all input schemas)

- `ParticipantCreate.schema.json`
- `ParticipantUpdate.schema.json`
- `CreateDidRequest.schema.json`
- `DidUpdate.schema.json`
- `DidDocument.schema.json`
- `RequestVcRequest.schema.json`
- `ListVcsQuery.schema.json`
- `PresentVcRequest.schema.json`
- `DeleteVcRequest.schema.json`
- `IssueVcRequest.schema.json`
- `PresentationRequest.schema.json`
- `VerifyPresentationRequest.schema.json`

For full API details (responses, errors, servers), see the [OpenAPI spec](../openapi.yaml) at the project root.
