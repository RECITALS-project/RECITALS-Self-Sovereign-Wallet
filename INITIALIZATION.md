# Wallet Initialization Guide

This guide walks you through setting up the wallet system from scratch.

## Prerequisites

- Node.js installed
- All dependencies installed (`npm install`)

## Step 1: Reset Databases (if starting fresh)

If you're starting fresh or need to fix data inconsistencies:

```bash
npm run reset:databases
```

This will delete both `veramo.sqlite` (application database) and `blockchain.sqlite` (blockchain simulation).

## Step 2: Run Migrations

Create the database schemas:

```bash
# Create application database tables
npm run migrate

# Create blockchain database tables
npm run migrate:blockchain
```

## Step 3: Start Services

In separate terminals, start each service:

```bash
# Terminal 1: Shared service (DID management)
npm run start:shared

# Terminal 2: Holder service (wallet)
npm run start:holder

# Terminal 3: Issuer service
npm run start:issuer

# Terminal 4: Verifier service
npm run start:verifier
```

## Step 4: Create Participants

Create the three required participants (holder, issuer, verifier):

```bash
# Create holder
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title": "Alice", "role": "holder"}'

# Create issuer (e.g., Ministry of Health)
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title": "Ministry of Health", "role": "issuer"}'

# Create verifier
curl -X POST http://localhost:3000/participants \
  -H "Content-Type: application/json" \
  -d '{"title": "Hospital", "role": "verifier"}'
```

## Step 5: Create DIDs

Each participant needs exactly ONE DID. Create DIDs for each:

```bash
# Create DID for holder
curl -X POST http://localhost:3000/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle": "Alice"}'

# Create DID for issuer
curl -X POST http://localhost:3000/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle": "Ministry of Health"}'

# Create DID for verifier
curl -X POST http://localhost:3000/dids \
  -H "Content-Type: application/json" \
  -d '{"participantTitle": "Hospital"}'
```

**Important Notes:**
- Each participant can only have **one active DID**
- If you try to create a second DID for the same participant, you'll get an error
- DIDs are automatically registered on the blockchain when created
- The holder's DID is **automatically used** when requesting VCs - you don't need to send it

## Step 6: Verify Setup

Check that everything is set up correctly:

```bash
# List all participants
curl http://localhost:3000/participants

# List all DIDs
curl http://localhost:3000/dids

# Resolve a DID (replace with actual DID)
curl http://localhost:3000/dids/resolve/did:sideos:v001:YOUR_DID_HERE
```

## Wallet Workflow

Once initialized, the wallet workflow is:

1. **Request VC** (Holder → Issuer)
   - Holder's DID is **automatically** used - no need to send it
   - The system ensures the holder's DID is registered on blockchain
   
2. **List VCs** (Holder)
   - View all credentials owned by the holder
   
3. **Request Presentation** (Verifier → Holder)
   - Verifier requests specific VCs with a challenge
   
4. **Present VP** (Holder → Verifier)
   - Holder creates a verifiable presentation
   - System ensures holder's DID is registered on blockchain
   
5. **Verify VP** (Verifier)
   - Verifier validates the presentation

## Key Design Decisions

### Automatic DID Usage
- **Holder's DID is automatic**: When requesting a VC, the holder's DID is automatically determined from the database. Any `id` in `subjectData` is ignored and replaced with the holder's DID.
- **One DID per participant**: Each participant (holder, issuer, verifier) can only have one active DID. This prevents confusion and ensures consistency.

### Blockchain Registration
- DIDs are automatically registered on the blockchain when:
  - Created via `POST /dids`
  - Used in `POST /request-vc` (if not already registered)
  - Used in `POST /present-vp` (if not already registered)

This ensures DIDs can always be resolved for verification.

## Troubleshooting

### "Holder DID not found"
- Make sure you've created a participant with `role: "holder"`
- Make sure you've created a DID for that participant
- Check that the DID status is `"active"`

### "DID already registered"
- This is expected if the DID already exists on the blockchain
- The system will continue normally

### "Participant already has an active DID"
- Each participant can only have one active DID
- Deactivate the existing DID first if you need to create a new one

### Verification fails
- Ensure the holder's DID is registered on the blockchain
- Check that the DID can be resolved: `GET /dids/resolve/{did}`
- The system automatically registers DIDs when needed, but you can manually trigger it by using the DID in a request

