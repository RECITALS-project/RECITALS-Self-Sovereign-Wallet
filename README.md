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

### 1. Install required packages
```bash
npm install
```

### 2. Create database tables
```bash
npx typeorm-ts-node-commonjs migration:run
#In case of error
npx typeorm-ts-node-commonjs migration:run -d ./src/db/index.ts
```

### 3. Start APIs
```bash
# Terminal 1: Holder API
npm run start:api 

# Terminal 2: Issuer API
npm run start:issuer

# Terminal 3: Verifier API
npm run start:verifier 
```

---

## Security Note

Private cryptographic keys are generated as **non-extractable** and are never exposed in plaintext.
This design prepares the wallet for future integration with **HSM or TEE-backed Key Management Systems**,
allowing signing operations without direct access to private key material.


## Usage Flow

### 1. Create a DID for holder, verifier and issuer

```bash
curl -X POST http://localhost:3000/create-did -H "Content-Type: application/json"   -d '{"alias": "my-holder-alias"}'
curl -X POST http://localhost:3001/create-did -H "Content-Type: application/json"   -d '{"alias": "my-verifier-alias"}'
curl -X POST http://localhost:3002/create-did -H "Content-Type: application/json"   -d '{"alias": "my-issuer-alias"}'
```

---

### 2. Test a VC Request to the issuer (Medical Licence)

```bash
curl -X POST http://localhost:3000/request-vc \
  -H "Content-Type: application/json" \
  -d '{
    "type": "MedicalLicense",
    "subjectData": {
      "name": "Alice Test",
      "role": "Medical Assistant",
      "licenseId": "MED123456"
    },
    "issuerAlias": "my-issuer-alias"
  }'
```
---

### 3. List all VCs

```bash
curl http://localhost:3000/list-vcs 
```
---

### 4. Request a Presentation Challenge from the Verifier

```bash
curl -X POST http://localhost:3001/request-vp -H "Content-Type: application/json" -d '{"requestedType":"MedicalLicense"}'
```
---

### 5. Present Credentials to the Verifier

```bash
curl -X POST http://localhost:3000/present-vc -H "Content-Type: application/json" -d '{
"nonce": "<nonce-from-verifier>",
"domain": "<domain-from-verifier>",
"type":"MedicalLicense" 
}'
```
---

### 6. Verify the Verifiable Presentation

```bash
curl -X POST http://localhost:3001/verify-vp
-H "Content-Type: application/json"
-d '{
"verifiablePresentation": "<VP JWT from holder>",
"nonce": "<from step 4>",
"domain": "<from step 4>"
}'
```
---

## Next Steps
- [ ] Update `/request-vc` to store VC JWT IDs (`jti`) field in the db
- [ ] Update `/list-vcs` to include the `jti` field in every credential summary  
- [ ] Refactor `/present-vc` to accept a list of `jti` for user-driven selective disclosure  
- [ ] Fix `/delete-vc` to delete VCs based on their `jti`.
