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

**DELTE /participants/:id**
```
curl -X DELETE http://localhost:3000/participants/1 -H "Content-Type: application/json"
```