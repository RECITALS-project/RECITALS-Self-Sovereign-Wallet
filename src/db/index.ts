import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { migrations as veramoMigrations, Entities, entitiesConcat } from '@veramo/data-store'
import { Participant } from './entities/Participant.js';
import { Did } from './entities/Did.js';
import { DidDocument } from './entities/DidDocument.js';
import { DidDidDocument } from './entities/DidDidDocument.js';
import { DidKey } from './entities/Key.js';
import { VerifiableCredential } from './entities/VerifiableCredential.js';
import { PresentationChallenge } from './entities/PresentationChallenge.js';
import { DidRecord } from './entities/blockchain/DidRecord.js';
import { VerificationMethod } from './entities/blockchain/VerificationMethod.js';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { mkdirSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const shouldSynchronizeApp = process.env.DB_SYNCHRONIZE === 'true'

// DB location: use DB_PATH if set (e.g. Docker /app/data), otherwise project-root/data/
// so a fresh clone always has a predictable, writable path without depending on process.cwd()
const projectRoot = resolve(__dirname, '..', '..')
const defaultDbDir = resolve(projectRoot, 'data')
const dbDir = process.env.DB_PATH || defaultDbDir
const appDbPath = resolve(dbDir, 'veramo.sqlite')
const blockchainDbPath = resolve(dbDir, 'blockchain.sqlite')

function ensureDbDir(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
}
ensureDbDir(dbDir)

// Application database (private data, custom entities)
export const dbConnection = new DataSource({
  type: 'sqlite',
  database: appDbPath,
  synchronize: shouldSynchronizeApp,
  // Explicitly list entities to avoid loading blockchain entities
  entities: entitiesConcat(Entities as unknown[], [
    Participant,
    Did,
    DidDocument,
    DidDidDocument,
    DidKey,
    VerifiableCredential,
    PresentationChallenge,
  ]) as Array<string | Function>,
  migrations: [__dirname + '/migrations/*.{ts,js}', ...veramoMigrations],
})

// Blockchain simulation database (public, immutable DID records)
export const blockchainDbConnection = new DataSource({
  type: 'sqlite',
  database: blockchainDbPath,
  // keep migrations as the single source of truth; no auto-sync here
  synchronize: false,
  entities: [
    DidRecord,
    VerificationMethod,
  ],
  migrations: [__dirname + '/migrations/blockchain/*.{ts,js}'],
  logging: false,
})
