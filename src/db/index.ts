import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { Entities, migrations as veramoMigrations } from '@veramo/data-store'
import { Identity } from './entities/Identity';
import { DidRegistry } from './entities/DidRegistry';
import { Key } from './entities/Key';
import { VerifiableCredential } from './entities/VerifiableCredential';

export const dbConnection = new DataSource({
  type: 'sqlite',
  database: './veramo.sqlite',
  synchronize: false,
  migrations:[...veramoMigrations, './src/migrations/*.ts'],
  entities: [
    ...Entities,
    DidRegistry,
    Identity,
    Key,
    VerifiableCredential,
  ],
})
