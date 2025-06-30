# Veramo Wallet (SSW)

This project is a Self-Sovereign Wallet (SSW) built with the Veramo framework, supporting:

- ✅ DID creation
- ✅ Receiving and storing VCs
- ✅ Listing VCs
- ✅ Presenting VCs
- ✅ Delete VCs

This wallet acts as a **Holder** for Verifiable Credentials and interacts with a local **Issuer** and **Verifier**.

## Running the Wallet

```bash
#Install required packages
npm install

# Terminal 1: Holder API
npm run start:api 

# Terminal 2: Issuer API
npm run start:issuer

# Terminal 3: Verifier API
npm run start:verifier 

# Create a DID
curl -X POST http://localhost:3000/create-did 

# Test a VC Request to the issuer (Medical Licence)
curl -X POST http://localhost:3000/request-vc \
  -H "Content-Type: application/json" \
  -d '{
    "type": "medicalLicense",
    "subjectData": {
      "name": "Alice Test",
      "role": "Medical Assistant",
      "licenseId": "MED123456"
    }
  }'

#List all VCs
curl http://localhost:3000/list-vcs 

#Present VCs to Verifier
curl -X POST http://localhost:3000/present-vc \
  -H "Content-Type: application/json" \
  -d '{
    "hashes": [
      <your_vc_hash>
    ]
  }'

#Delete VC
curl -X DELETE http://localhost:3000/delete-vc \
  -H "Content-Type: application/json" \
  -d '{
    "hashes": [
      "vc_hash",
      ...
    ]
  }'

