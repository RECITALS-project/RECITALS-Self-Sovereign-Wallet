import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { migrations as veramoMigrations } from '@veramo/data-store'
import { Identity } from './entities/Identity';
import { DidRegistry } from './entities/DidRegistry';
import { Key } from './entities/Key';
import { VerifiableCredential } from './entities/VerifiableCredential';
import { PresentationChallenge } from './entities/PresentationChallenge';

export const dbConnection = new DataSource({
  type: 'sqlite',
  database: './veramo.sqlite',
  synchronize: true,
  migrations:[...veramoMigrations, './src/migrations/*.ts'],
  entities: [
    DidRegistry,
    Identity,
    Key,
    VerifiableCredential,
    PresentationChallenge,
  ],
})
