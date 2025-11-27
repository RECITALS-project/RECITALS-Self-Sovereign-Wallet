# Database
The database implementation relies on TypeORM.

### Generate migrations with:
(be sure that you are on the root of the project)
```
npx typeorm-ts-node-commonjs migration:generate ./src/migrations/<name-of-migration> -d ./src/db/index.ts
```

Apply the migrations with:
```
npx typeorm-ts-node-commonjs migration:run -d ./src/db/index.ts
```

Revert migration with:
```
npx typeorm-ts-node-commonjs migration:revert -d src/db/index.ts
```
