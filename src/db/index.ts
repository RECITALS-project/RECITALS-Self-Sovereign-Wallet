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
import { AutoMigration1765885737693 } from './migrations/1765885737693-AutoMigration.js'
import { KeyRefSupport1767000000000 } from './migrations/1767000000000-KeyRefSupport.js'
import { RenameKeyTable1767001000000 } from './migrations/1767001000000-RenameKeyTable.js'
import { RemovePrivateJwk1769600000000 } from './migrations/1769600000000-RemovePrivateJwk.js'
import { CreateBlockchainTables1766000000000 } from './migrations/blockchain/1766000000000-CreateBlockchainTables.js'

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

function dedupeMigrations(migrations: Array<string | Function>): Array<string | Function> {
  const seen = new Set<string>()
  const out: Array<string | Function> = []
  for (const m of migrations) {
    // TypeORM detects duplicates by the migration INSTANCE `.name` (not necessarily the class name).
    // Some upstream packages ship migrations whose class names differ but instance `.name` collides
    // with local migrations. Deduplicate on the same key TypeORM uses.
    let key: string
    if (typeof m === 'function') {
      try {
        const inst = new (m as any)()
        key = typeof inst?.name === 'string' && inst.name.length ? inst.name : m.name
      } catch {
        key = m.name
      }
    } else {
      key = String(m)
    }
    if (seen.has(key)) continue
    seen.add(key)
    out.push(m)
  }
  return out
}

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
  // Explicitly list local migrations to avoid duplicate discovery issues.
  migrations: dedupeMigrations([
    AutoMigration1765885737693,
    KeyRefSupport1767000000000,
    RenameKeyTable1767001000000,
    RemovePrivateJwk1769600000000,
    ...veramoMigrations,
  ]),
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
  migrations: dedupeMigrations([CreateBlockchainTables1766000000000]),
  logging: false,
})
