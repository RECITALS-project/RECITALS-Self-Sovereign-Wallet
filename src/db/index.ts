import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { migrations as veramoMigrations } from '@veramo/data-store'
import { Participant } from './entities/Participant.js';
import { Did } from './entities/Did.js';
import { DidDocument } from './entities/DidDocument.js';
import { DidDidDocument } from './entities/DidDidDocument.js';
import { Key } from './entities/Key.js';
import { VerifiableCredential } from './entities/VerifiableCredential.js';
import { PresentationChallenge } from './entities/PresentationChallenge.js';
import { DidRecord } from './entities/blockchain/DidRecord.js';
import { VerificationMethod } from './entities/blockchain/VerificationMethod.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Application database (private data)
export const dbConnection = new DataSource({
  type: 'sqlite',
  database: './veramo.sqlite',
  synchronize: false,
  // Explicitly list entities to avoid loading blockchain entities
  entities: [
    Participant,
    Did,
    DidDocument,
    DidDidDocument,
    Key,
    VerifiableCredential,
    PresentationChallenge,
  ],
  migrations: [__dirname + '/../migrations/*.{ts,js}'],
})

// Blockchain simulation database (public, immutable DID records)
export const blockchainDbConnection = new DataSource({
  type: 'sqlite',
  database: './blockchain.sqlite',
  synchronize: false,
  entities: [
    DidRecord,
    VerificationMethod,
  ],
  migrations: [__dirname + '/../migrations/blockchain/*.{ts,js}'],
  logging: false,
})
