# Shared routes documentation

All the routes are defined inside the `routes/` directory. Current naming convention is `<resource>Routes.ts`.

Directory structure and naming are subject to change as the project evolves.

### Participants

**POST /participants**
```
curl -X POST http://localhost:3000/participants -H "Content-Type: application/json" -d '{"title": "Greek Ministry of Justice", "role": "issuer"}'
```

**GET /participants**
```
curl -X GET http://localhost:3000/participants -H "Content-Type: application/json"
```

**GET /participants/:id**
```
curl -X GET http://localhost:3000/participants/1 -H "Content-Type: application/json"
```

**PATCH /participants/:id**
```
curl -X PATCH http://localhost:3000/participants/1 -H "Content-Type: application/json" -d '{"title": "Portuguese Ministry of Justice"}'
```

**DELETE /participants/:id**
```
curl -X DELETE http://localhost:3000/participants/1 -H "Content-Type: application/json"
```

### Dids

**POST /dids**

Request body:
```
curl -X POST http://localhost:3000/dids -H "Content-Type: application/json" -d '{"participantTitle": "Greek Ministry of Justice"}'
```

**GET /dids**
```
curl -X GET http://localhost:3000/dids -H "Content-Type: application/json"
```

**GET /dids/:id**
```
curl -X GET http://localhost:3000/dids/1 -H "Content-Type: application/json"
```

**PATCH /dids/:id**
```
curl -X PATCH http://localhost:3000/dids/1 -H "Content-Type: application/json" -d '{"status": "deactivate"}'
```

**DELETE /dids/:id**

The DID is not removed from the database but its status is set to deactivated.
```
curl -X DELETE http://localhost:3000/dids/1 -H "Content-Type: application/json"
```



### Did Documents

**POST /did-documents**

```bash
curl -X POST http://localhost:3000/did-documents \
  -H "Content-Type: application/json" \
  -d '{
    "alsoKnownAs": [],
    "controller": [],
    "verificationMethod": [],
    "authentication": [],
    "assertionMethod": [],
    "keyAgreement": [],
    "capabilityInvocation": [],
    "capabilityDelegation": [],
    "service": []
  }'
```

**GET /did-documents**

```bash
curl -X GET http://localhost:3000/did-documents/1
```

**GET /did-documents/:id**

```bash
curl -X GET http://localhost:3000/did-documents
```

**PATCH /did-documents/:id**

```bash
curl -X PATCH http://localhost:3000/did-documents/1 \
  -H "Content-Type: application/json" \
  -d '{
    "controller": ["did:example:12345"],
    "service": [
      {
        "id": "service-1",
        "type": "LinkedDomains",
        "serviceEndpoint": "https://example.com"
      }
    ]
  }'
```

**DELETE did-documents/:id**
```bash
curl -X DELETE http://localhost:3000/did-documents/1
```
