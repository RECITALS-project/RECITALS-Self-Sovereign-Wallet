import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { migrations as veramoMigrations } from '@veramo/data-store'
import { Participant } from './entities/Participant';
import { Did } from './entities/Did';
import { DidDocument } from './entities/DidDocument';
import { Key } from './entities/Key';
import { VerifiableCredential } from './entities/VerifiableCredential';
import { PresentationChallenge } from './entities/PresentationChallenge';

export const dbConnection = new DataSource({
  type: 'sqlite',
  database: './veramo.sqlite',
  synchronize: false,
  entities: [__dirname + "/entities/*.{ts,js}"],
  migrations: [__dirname + '/../migrations/*.{ts,js}'],
})
