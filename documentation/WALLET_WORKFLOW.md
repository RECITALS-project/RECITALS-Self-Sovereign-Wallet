# Wallet Workflow & Testing Guide

## Overview

This Self-Sovereign Wallet (SSW) implements a complete Verifiable Credential (VC) ecosystem with three actors:
- **Holder** (port 3001): Stores and presents credentials
- **Issuer** (port 3002): Issues verifiable credentials
- **Verifier** (port 3003): Verifies credential presentations
- **Shared** (port 3000): Participant and DID management

## Key Design Principles

1. **Automatic Holder DID**: The holder's DID is automatically determined from the database when requesting VCs. You should **NOT** include `id` in `subjectData` - it will be ignored and replaced with the holder's DID.

2. **One DID Per Participant**: Each participant (holder, issuer, verifier) can only have one active DID. This prevents confusion and ensures consistency.

3. **Automatic Blockchain Registration**: DIDs are automatically registered on the blockchain when:
   - Created via `POST /dids`
   - Used in `POST /request-vc` (if not already registered)
   - Used in `POST /present-vp` (if not already registered)

For detailed initialization steps, see [INITIALIZATION.md](./INITIALIZATION.md).

---

## Prerequisites

1. **Reset databases (if starting fresh):**
   ```bash
   npm run reset:databases      # Deletes both databases
   ```

2. **Run migrations:**
   ```bash
   npm run migrate              # Application database
   npm run migrate:blockchain  # Blockchain database
   ```

3. **Start all services:**
   ```bash
   # Terminal 1: Shared API
   npm run start:shared

   # Terminal 2: Holder API
   npm run start:holder

   # Terminal 3: Issuer API
   npm run start:issuer

   # Terminal 4: Verifier API
   npm run start:verifier
   ```

4. **Initialize participants and DIDs** (see [INITIALIZATION.md](./INITIALIZATION.md) for detailed steps)

---

## Complete Workflow

### Phase 1: Setup - Create Participants & DIDs

#### Step 1.1: Create Participants (Shared Service - Port 3000)

**Create Holder:**
```bash
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Alice Holder",
    "role": "holder"
  }'
```

**Response:**
```json
{
  "id": 1,
  "title": "Alice Holder",
  "role": "holder",
  "created_at": "2024-01-15T10:00:00.000Z",
  "updated_at": "2024-01-15T10:00:00.000Z"
}
```

**Create Issuer:**
```bash
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Ministry of Health",
    "role": "issuer"
  }'
```

**Create Verifier:**
```bash
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Hospital Verifier",
    "role": "verifier"
  }'
```

**List all participants:**
```bash
curl http://localhost:3000/participants
```

---

#### Step 1.2: Create DIDs for Each Participant

**Create Holder DID (on Holder Service - Port 3001):**
```bash
curl -X POST http://localhost:3001/dids \
  -H "Content-Type: application/json" \
  -d '{
    "participantTitle": "Alice Holder"
  }'
```

**Response:**
```json
{
  "id": 1,
  "value": "did:sideos:v001:ABC123...",
  "status": "active",
  "participant_id": {
    "id": 1,
    "title": "Alice Holder",
    "role": "holder"
  },
  "created_at": "2024-01-15T10:00:00.000Z",
  "updated_at": "2024-01-15T10:00:00.000Z"
}
```

**Important Notes:**
- Each participant can only have **one active DID**
- If you try to create a second DID for the same participant, you'll get an error
- DIDs are automatically registered on the blockchain when created
- **You don't need to save the DID value** - it's automatically used when requesting VCs

**Create Issuer DID (on Issuer Service - Port 3002):**
```bash
curl -X POST http://localhost:3002/dids \
  -H "Content-Type: application/json" \
  -d '{
    "participantTitle": "Ministry of Health"
  }'
```

**Create Verifier DID (on Verifier Service - Port 3003):**
```bash
curl -X POST http://localhost:3003/dids \
  -H "Content-Type: application/json" \
  -d '{
    "participantTitle": "Hospital Verifier"
  }'
```

**List all DIDs:**
```bash
curl http://localhost:3001/dids
```

**Get DID by value (for resolver):**
```bash
curl http://localhost:3001/dids/did:sideos:v001:ABC123...
```

**Resolve DID:**
```bash
curl http://localhost:3001/dids/resolve/did:sideos:v001:ABC123...
```

---

### Phase 2: Credential Issuance

#### Step 2.1: Request a Verifiable Credential (Holder → Issuer)

**Request Medical License Credential:**
```bash
curl -X POST http://localhost:3001/request-vc \
  -H "Content-Type: application/json" \
  -d '{
    "type": "MedicalLicenseCredential",
    "subjectData": {
      "name": "Dr. Alice Smith",
      "license": {
        "licenseNumber": "GR-2024-12345",
        "status": "active",
        "issueDate": "2024-01-15",
        "expiryDate": "2025-01-15",
        "specialization": "Neuro"
      }
    },
    "issuerAlias": "Ministry of Health"
  }'
```

**Important Notes:**
- **Do NOT include `"id"` in `subjectData`** - the holder's DID is automatically determined from the database
- Any `"id"` you provide will be ignored and replaced with the holder's DID
- The system ensures the holder's DID is registered on the blockchain before requesting the VC
- The holder must have exactly one active DID (created in Step 1.2)

**Response:**
```json
{
  "verifiableCredential": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImRpZDpzaWRlb3M6djAwMTpBQkMxMjMuLi4ja2V5LTEifQ..."
}
```

The VC is automatically stored in the holder's wallet with the holder's DID as the subject.

---

#### Step 2.2: List Stored Credentials (Holder)

**List all VCs:**
```bash
curl http://localhost:3001/list-vcs
```

**Response:**
```json
{
  "credentials": [
    {
      "id": "uuid-here",
      "type": "MedicalLicenseCredential",
      "issuer": "did:sideos:v001:ISSUER123...",
      "subject": "did:sideos:v001:ABC123...",
      "created_at": "2024-01-15T10:00:00.000Z",
      "vcData": {
        "@context": ["https://www.w3.org/2018/credentials/v1"],
        "type": ["VerifiableCredential", "MedicalLicenseCredential"],
        "credentialSubject": {
          "id": "did:sideos:v001:ABC123...",
          "name": "Dr. Alice Smith",
          "license": {
            "licenseNumber": "GR-2024-12345",
            "status": "active",
            "issueDate": "2024-01-15",
            "expiryDate": "2025-01-15",
            "specialization": "General Practice"
          }
        }
      }
    }
  ]
}
```

**Save the VC `id`** - you'll need it for presentation!

---

### Phase 3: Credential Presentation & Verification

#### Step 3.1: Request Presentation Challenge (Verifier)

**Request a presentation challenge:**
```bash
curl -X POST http://localhost:3003/request \
  -H "Content-Type: application/json" \
  -d '{
    "policyName": "medicalLicensure"
  }'
```

**Available policies:**
- `medicalLicensure` - Medical license verification
- `ageVerification` - Age over 18 verification

**Response:**
```json
{
  "challenge": "a1b2c3d4e5f6...",
  "domain": "verifier.recitals.local",
  "presentation_definition": {
    "id": "medical-licensure-pd",
    "name": "Medical Licensure Verification",
    "input_descriptors": [...]
  },
  "requestId": "uuid-here",
  "version": "2.0.0",
  "format": "dif-pe-v2"
}
```

**Save `challenge` and `domain`** - you'll need them for presentation!

---

#### Step 3.2: Present Credentials (Holder → Verifier)

**Present the VC:**
```bash
curl -X POST http://localhost:3001/present-vc \
  -H "Content-Type: application/json" \
  -d '{
    "challenge": "09ea0d2945addf45c12ee42682b1327cf7604a784b394c3cc1f5a769a829de16",
    "domain": "verifier.recitals.local",
    "vcIds": ["11eed3ee-c002-40d5-8577-0eddba6534a0"]
  }'
```

**Response:**
```json
{
  "verifiablePresentation": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImRpZDpzaWRlb3M6djAwMTpBQkMxMjMuLi4ja2V5LTEifQ..."
}
```

**Save the VP JWT** for verification!

---

#### Step 3.3: Verify Presentation (Verifier)

**Verify the VP:**
```bash
curl -X POST http://localhost:3003/verify \
  -H "Content-Type: application/json" \
  -d '{
    "verifiablePresentation": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImRpZDpzaWRlb3M6djAwMTo5VDUxcGFDd25RbjF6M2libTJEcnhwSGFIOXZCZERFRm1hTFlzam5qQ0tFNSNrZXktMSJ9.eyJob2xkZXIiOiJkaWQ6c2lkZW9zOnYwMDE6OVQ1MXBhQ3duUW4xejNpYm0yRHJ4cEhhSDl2QmRERUZtYUxZc2puakNLRTUiLCJ2cCI6eyJAY29udGV4dCI6WyJodHRwczovL3d3dy53My5vcmcvMjAxOC9jcmVkZW50aWFscy92MSJdLCJ0eXBlIjoiVmVyaWZpYWJsZVByZXNlbnRhdGlvbiIsInZlcmlmaWFibGVDcmVkZW50aWFsIjpbImV5SmhiR2NpT2lKRlV6STFOaUlzSW5SNWNDSTZJa3BYVkNJc0ltdHBaQ0k2SW1ScFpEcHphV1JsYjNNNmRqQXdNVG81VkRVeGNHRkRkMjVSYmpGNk0ybGliVEpFY25od1NHRklPWFpDWkVSRlJtMWhURmx6YW01cVEwdEZOU05yWlhrdE1TSjkuZXlKcGMzTWlPaUprYVdRNmMybGtaVzl6T25Zd01ERTZPVlExTVhCaFEzZHVVVzR4ZWpOcFltMHlSSEo0Y0VoaFNEbDJRbVJFUlVadFlVeFpjMnB1YWtOTFJUVWlMQ0p6ZFdJaU9pSmthV1E2YzJsa1pXOXpPbll3TURFNk9WUTFNWEJoUTNkdVVXNHhlak5wWW0weVJISjRjRWhoU0RsMlFtUkVSVVp0WVV4WmMycHVha05MUlRVaUxDSnVZbVlpT2pFM05qYzVOakU0TXpVc0ltbGhkQ0k2TVRjMk56azJNVGd6TlN3aVpYaHdJam94TnprNU5EazNPRE0xTENKcWRHa2lPaUl5TnpSaFpHVmtNeTB3WldKaUxUUmhabVl0T1RFd09DMDNaR0kxTVRBMk0yVTVNamtpTENKMll5STZleUpBWTI5dWRHVjRkQ0k2V3lKb2RIUndjem92TDNkM2R5NTNNeTV2Y21jdk1qQXhPQzlqY21Wa1pXNTBhV0ZzY3k5Mk1TSmRMQ0owZVhCbElqcGJJbFpsY21sbWFXRmliR1ZEY21Wa1pXNTBhV0ZzSWl3aVRXVmthV05oYkV4cFkyVnVjMlZEY21Wa1pXNTBhV0ZzSWwwc0ltTnlaV1JsYm5ScFlXeFRZMmhsYldFaU9uc2lhV1FpT2lKb2RIUndjem92TDNOamFHVnRZUzV5WldOcGRHRnNjeTV2Y21jdlRXVmthV05oYkV4cFkyVnVjMlZEY21Wa1pXNTBhV0ZzTDNZeElpd2lkSGx3WlNJNklrcHpiMjVUWTJobGJXRldZV3hwWkdGMGIzSXlNREU0SW4wc0ltTnlaV1JsYm5ScFlXeFRkV0pxWldOMElqcDdJbTVoYldVaU9pSkVjaTRnUVd4cFkyVWdVMjFwZEdnaUxDSnNhV05sYm5ObElqcDdJbXhwWTJWdWMyVk9kVzFpWlhJaU9pSkhVaTB5TURJMExURXlNelExSWl3aWMzUmhkSFZ6SWpvaVlXTjBhWFpsSWl3aWFYTnpkV1ZFWVhSbElqb2lNakF5TkMwd01TMHhOU0lzSW1WNGNHbHllVVJoZEdVaU9pSXlNREkxTFRBeExURTFJaXdpYzNCbFkybGhiR2w2WVhScGIyNGlPaUpIWlc1bGNtRnNJRkJ5WVdOMGFXTmxJbjBzSW1sa0lqb2laR2xrT25OcFpHVnZjenAyTURBeE9qbFVOVEZ3WVVOM2JsRnVNWG96YVdKdE1rUnllSEJJWVVnNWRrSmtSRVZHYldGTVdYTnFibXBEUzBVMUluMTlmUS5POWFla0FiZmI2aUlNbjRyZTM5NjdUQ041T0c4YkdQdGtJQ3VIdDQwbFBIZUMzb01BYzdxUXRuenkwd2Z6LU11dms5bUtGT0pWYUFTS3YyS2M0MzI2USJdfSwibm9uY2UiOiIwOWVhMGQyOTQ1YWRkZjQ1YzEyZWU0MjY4MmIxMzI3Y2Y3NjA0YTc4NGIzOTRjM2NjMWY1YTc2OWE4MjlkZTE2IiwiaXNzIjoiZGlkOnNpZGVvczp2MDAxOjlUNTFwYUN3blFuMXozaWJtMkRyeHBIYUg5dkJkREVGbWFMWXNqbmpDS0U1IiwiYXVkIjoidmVyaWZpZXIucmVjaXRhbHMubG9jYWwiLCJpYXQiOjE3Njc5NjUyODEsImV4cCI6MTc2Nzk2NTU4MSwianRpIjoiYTMwMDQxMTEtYmEzNC00OGFhLWEwMTMtZmEwODMyMTU5Njc5In0.Xy88iqXg3c7BeO5aPZpGxCZdnVcYHj05bAMmM_tFQ_RIUjaf6px0btIvRxHGAJNihCv-7tvNjp1Qf8uFLvSFYg",
    "challenge": "09ea0d2945addf45c12ee42682b1327cf7604a784b394c3cc1f5a769a829de16",
    "domain": "verifier.recitals.local"
  }'
```

**Response (Success):**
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

**Response (Failure):**
```json
{
  "error": "Presentation verification failed",
  "verified": false
}
```

---

## All Available Routes

### Shared Service (Port 3000)

#### Participants
- `POST /participants` - Create participant
- `GET /participants` - List all participants
- `GET /participants/:id` - Get participant by ID
- `PATCH /participants/:id` - Update participant
- `DELETE /participants/:id` - Delete participant

#### DIDs (via shared router)
- `POST /dids` - Create DID
- `GET /dids` - List all DIDs
- `GET /dids/:didValue` - Get DID by value (DID string)
- `GET /dids/id/:id` - Get DID by numeric ID
- `GET /dids/resolve/:id` - Resolve DID to DID Document
- `PATCH /dids/:id` - Update DID
- `DELETE /dids/:id` - Deactivate DID

#### DID Documents
- `POST /did-documents` - Create DID document
- `GET /did-documents` - List all DID documents
- `GET /did-documents/:id` - Get DID document by ID
- `PATCH /did-documents/:id` - Update DID document
- `DELETE /did-documents/:id` - Delete DID document

---

### Holder Service (Port 3001)

#### DIDs (via shared router)
- Same as Shared Service above

#### Credentials
- `POST /request-vc` - Request VC from issuer
- `GET /list-vcs` - List all stored VCs
- `POST /list-vcs` - List VCs (with query filter)
- `POST /present-vc` - Create and present VP
- `DELETE /delete-vc` - Delete VC (by JTI - needs update)

---

### Issuer Service (Port 3002)

#### DIDs (via shared router)
- Same as Shared Service above

#### Credential Issuance
- `POST /issue-vc` - Issue a verifiable credential

**Request body:**
```json
{
  "type": "MedicalLicenseCredential",
  "subjectData": {
    "name": "Dr. Alice Smith",
    "license": {
      "licenseNumber": "GR-2024-12345",
      "status": "active",
      "issueDate": "2024-01-15",
      "expiryDate": "2025-01-15",
      "specialization": "General Practice"
    }
  },
  "issuerAlias": "Ministry of Health"
}
```

**Note:** The `subjectData.id` (holder DID) is automatically determined by the holder service - do not include it in the request.

---

### Verifier Service (Port 3003)

#### DIDs (via shared router)
- Same as Shared Service above

#### Verification
- `POST /request` - Request presentation challenge
- `POST /verify` - Verify verifiable presentation

---

## Testing Checklist

### ✅ Setup Phase
- [ ] Create holder participant
- [ ] Create issuer participant
- [ ] Create verifier participant
- [ ] Create holder DID
- [ ] Create issuer DID
- [ ] Create verifier DID
- [ ] Verify DIDs are registered on blockchain
- [ ] Test DID resolution

### ✅ Credential Issuance
- [ ] Request Medical License VC
- [ ] Verify VC is stored in holder wallet
- [ ] List all VCs
- [ ] Verify VC schema validation

### ✅ Presentation & Verification
- [ ] Request presentation challenge
- [ ] Present VC to verifier
- [ ] Verify presentation succeeds
- [ ] Test replay attack prevention (use same challenge twice)
- [ ] Test expired challenge
- [ ] Test invalid VC presentation

---

## Common Issues & Solutions

### Issue: "Participant not found"
**Solution:** Make sure you created the participant first on the shared service (port 3000)

### Issue: "DID not found" or "Holder DID not found"
**Solution:** 
- Verify the DID was created successfully
- Check the DID is registered on blockchain: `GET /dids/:didValue`
- Ensure you're using the correct service port
- Make sure you created a participant with `role: "holder"` first
- The holder's DID is automatically used - you don't need to provide it manually

### Issue: "Participant already has an active DID"
**Solution:** 
- Each participant can only have one active DID
- This is by design to prevent confusion
- Deactivate the existing DID first if you need to create a new one

### Issue: "Schema validation failed"
**Solution:** 
- Check the credential data matches the schema exactly
- For MedicalLicenseCredential, ensure:
  - `licenseNumber` format: `XX-YYYY-ZZZZZ` (e.g., "GR-2024-12345")
  - `status` is one of: "active", "suspended", "revoked", "expired"
  - Dates are in ISO 8601 format: "YYYY-MM-DD"

### Issue: "Challenge already used"
**Solution:** This is expected! Each challenge can only be used once (replay attack prevention). Request a new challenge.

### Issue: "Verification method not found" or "DID not found or deactivated"
**Solution:** 
- DIDs are automatically registered on the blockchain when:
  - Created via `POST /dids`
  - Used in `POST /request-vc` (if not already registered)
  - Used in `POST /present-vc` (if not already registered)
- If verification still fails, check blockchain database: `blockchain.sqlite`
- Try resolving the DID: `GET /dids/resolve/{did}`

---

## Quick Test Script

Save this as `test-workflow.sh`:

```bash
#!/bin/bash

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Wallet Workflow Test ===${NC}\n"

# 1. Create participants
echo -e "${GREEN}1. Creating participants...${NC}"
HOLDER_ID=$(curl -s -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Holder","role":"holder"}' | jq -r '.id')
echo "Holder ID: $HOLDER_ID"

ISSUER_ID=$(curl -s -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Issuer","role":"issuer"}' | jq -r '.id')
echo "Issuer ID: $ISSUER_ID"

# 2. Create DIDs
echo -e "\n${GREEN}2. Creating DIDs...${NC}"
HOLDER_DID=$(curl -s -X POST http://localhost:3001/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle":"Test Holder"}' | jq -r '.value')
echo "Holder DID: $HOLDER_DID"

ISSUER_DID=$(curl -s -X POST http://localhost:3002/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle":"Test Issuer"}' | jq -r '.value')
echo "Issuer DID: $ISSUER_DID"

# 3. Request VC (holder DID is automatic - no need to include it)
echo -e "\n${GREEN}3. Requesting VC...${NC}"
VC_RESPONSE=$(curl -s -X POST http://localhost:3001/request-vc \
  -H "Content-Type: application/json" \
  -d "{
    \"type\": \"MedicalLicenseCredential\",
    \"subjectData\": {
      \"name\": \"Dr. Test User\",
      \"license\": {
        \"licenseNumber\": \"GR-2024-12345\",
        \"status\": \"active\",
        \"issueDate\": \"2024-01-15\",
        \"expiryDate\": \"2025-01-15\",
        \"specialization\": \"General Practice\"
      }
    },
    \"issuerAlias\": \"Test Issuer\"
  }")
echo "VC issued: $(echo $VC_RESPONSE | jq -r '.verifiableCredential' | cut -c1-50)..."

# 4. List VCs
echo -e "\n${GREEN}4. Listing VCs...${NC}"
VC_ID=$(curl -s http://localhost:3001/list-vcs | jq -r '.credentials[0].id')
echo "VC ID: $VC_ID"

# 5. Request presentation challenge
echo -e "\n${GREEN}5. Requesting presentation challenge...${NC}"
CHALLENGE_RESPONSE=$(curl -s -X POST http://localhost:3003/request \
  -H "Content-Type: application/json" \
  -d '{"policyName":"medicalLicensure"}')
CHALLENGE=$(echo $CHALLENGE_RESPONSE | jq -r '.challenge')
DOMAIN=$(echo $CHALLENGE_RESPONSE | jq -r '.domain')
echo "Challenge: $CHALLENGE"
echo "Domain: $DOMAIN"

# 6. Present VC
echo -e "\n${GREEN}6. Presenting VC...${NC}"
VP_RESPONSE=$(curl -s -X POST http://localhost:3001/present-vc \
  -H "Content-Type: application/json" \
  -d "{
    \"challenge\": \"$CHALLENGE\",
    \"domain\": \"$DOMAIN\",
    \"vcIds\": [\"$VC_ID\"]
  }")
VP_JWT=$(echo $VP_RESPONSE | jq -r '.verifiablePresentation')
echo "VP created: $(echo $VP_JWT | cut -c1-50)..."

# 7. Verify VP
echo -e "\n${GREEN}7. Verifying VP...${NC}"
VERIFY_RESPONSE=$(curl -s -X POST http://localhost:3003/verify \
  -H "Content-Type: application/json" \
  -d "{
    \"verifiablePresentation\": \"$VP_JWT\",
    \"challenge\": \"$CHALLENGE\",
    \"domain\": \"$DOMAIN\"
  }")
VERIFIED=$(echo $VERIFY_RESPONSE | jq -r '.result.verified')
echo "Verified: $VERIFIED"

if [ "$VERIFIED" = "true" ]; then
  echo -e "\n${GREEN}✅ Workflow test PASSED!${NC}"
else
  echo -e "\n${RED}❌ Workflow test FAILED!${NC}"
fi
```

Make it executable and run:
```bash
chmod +x test-workflow.sh
./test-workflow.sh
```

---

## Next Steps

After testing the basic workflow, you can:
1. Test with multiple credentials
2. Test selective disclosure (presenting specific VCs)
3. Test credential deletion
4. Test DID deactivation
5. Test error scenarios (invalid schemas, expired credentials, etc.)

