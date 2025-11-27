import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { migrations as veramoMigrations } from '@veramo/data-store'
import { Participant } from './entities/Participant.js';
import { Did } from './entities/Did.js';
import { DidDocument } from './entities/DidDocument.js';
import { Key } from './entities/Key.js';
import { VerifiableCredential } from './entities/VerifiableCredential.js';
import { PresentationChallenge } from './entities/PresentationChallenge.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export const dbConnection = new DataSource({
  type: 'sqlite',
  database: './veramo.sqlite',
  synchronize: false,
  entities: [__dirname + "/entities/*.{ts,js}"],
  migrations: [__dirname + '/../migrations/*.{ts,js}'],
})
