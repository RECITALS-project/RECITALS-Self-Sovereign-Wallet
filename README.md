# Veramo Wallet (SSW)

This project is a Self-Sovereign Wallet (SSW) built with the Veramo framework, supporting:

- ✅ DID creation
- ✅ Receiving and storing VCs
- ✅ Listing VCs
- ✅ Presenting VCs
- ✅ Delete VCs (needs update)

This wallet acts as a **Holder** for Verifiable Credentials and interacts with a local **Issuer** and **Verifier**.

---

## Getting Started

**After cloning**, the SQLite database files do not exist. Create them and run migrations once, then start the services.

### 1. Install dependencies
```bash
npm install
```

### 2. Create databases and run migrations

Creates the `data/` directory and the SQLite files (`data/veramo.sqlite`, `data/blockchain.sqlite`), then runs all migrations.

```bash
npm run create:databases
```

Alternatively you can run the two migration scripts separately:
```bash
npm run migrate              # application DB
npm run migrate:blockchain    # blockchain DB
```

### 3. Start APIs
```bash
# Terminal 1: Shared (participants, DIDs)
npm run start:shared

# Terminal 2: Holder
npm run start:holder

# Terminal 3: Issuer
npm run start:issuer

# Terminal 4: Verifier
npm run start:verifier
```

---

## Security Note

Private cryptographic keys are generated as **non-extractable** and are never exposed in plaintext.
This design prepares the wallet for future integration with **HSM or TEE-backed Key Management Systems**,
allowing signing operations without direct access to private key material.



## Usage Flow

### 1. Create participants first, then DIDs

**Create participants:**
```bash
# Holder
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title": "My Holder", "role": "holder"}'

# Issuer
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title": "My Issuer", "role": "issuer"}'

# Verifier
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title": "My Verifier", "role": "verifier"}'
```

**Create DIDs for each participant:**
```bash
# Holder DID (on holder service - port 3001)
curl -X POST http://localhost:3001/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle": "My Holder"}'

# Issuer DID (on issuer service - port 3002)
curl -X POST http://localhost:3002/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle": "My Issuer"}'

# Verifier DID (on verifier service - port 3003)
curl -X POST http://localhost:3003/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle": "My Verifier"}'
```

---

### 2. Test a VC Request to the issuer (Medical License)

```bash
curl -X POST http://localhost:3001/request-vc \
  -H "Content-Type: application/json" \
  -d '{
    "type": "MedicalLicenseCredential",
    "subjectData": {
      "id": "did:sideos:...",
      "name": "Alice Test",
      "license": {
        "licenseNumber": "GR-2024-12345",
        "status": "active",
        "issueDate": "2024-01-15",
        "expiryDate": "2025-01-15",
        "specialization": "General Practice"
      }
    },
    "issuerAlias": "My Issuer"
  }'
```

**Note:** Replace `"id": "did:sideos:..."` with the actual holder DID from step 1.
---

### 3. List all VCs

```bash
curl http://localhost:3001/list-vcs 
```
---

### 4. Request a Presentation Challenge from the Verifier

```bash
curl -X POST http://localhost:3003/request \
  -H "Content-Type: application/json" \
  -d '{"policyName": "medicalLicensure"}'
```

**Response will include:**
- `challenge`: Nonce for replay attack prevention
- `domain`: Domain for the presentation
- `presentation_definition`: DIF Presentation Exchange definition
- `requestId`: Unique request identifier
---

### 5. Present Credentials to the Verifier

```bash
curl -X POST http://localhost:3001/present-vc \
  -H "Content-Type: application/json" \
  -d '{
    "challenge": "<challenge-from-step-4>",
    "domain": "<domain-from-step-4>",
    "vcIds": ["<vc-id-from-list-vcs>"]
  }'
```

**Note:** Get the VC ID from the `list-vcs` response in step 3.
---

### 6. Verify the Verifiable Presentation

```bash
curl -X POST http://localhost:3003/verify \
  -H "Content-Type: application/json" \
  -d '{
    "verifiablePresentation": "<VP JWT from step 5>",
    "challenge": "<challenge-from-step-4>",
    "domain": "<domain-from-step-4>"
  }'
```

**Expected response:**
```json
{
  "message": "✅ Verifiable Presentation is valid",
  "result": {
    "verified": true,
    "schemaValidated": true,
    "challengeUsed": true
  }
}
```
---

## Next Steps
- [ ] Update `/request-vc` to store VC JWT IDs (`jti`) field in the db
- [ ] Update `/list-vcs` to include the `jti` field in every credential summary  
- [ ] Refactor `/present-vc` to accept a list of `jti` for user-driven selective disclosure  
- [ ] Fix `/delete-vc` to delete VCs based on their `jti`.

## Documentation

For detailed workflow and testing instructions, see [WALLET_WORKFLOW.md](./WALLET_WORKFLOW.md)
