#!/usr/bin/env node
/**
 * Database Reset Script
 * 
 * This script resets both the application and blockchain databases.
 * Use this when you need to start fresh or fix data inconsistencies.
 * 
 * Usage: npm run reset:databases
 */

import { unlink } from 'fs/promises'
import { existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)
const projectRoot = join(__dirname, '..')

const databases = [
  join(projectRoot, 'veramo.sqlite'),
  join(projectRoot, 'blockchain.sqlite'),
]

async function resetDatabases() {
  console.log('🗑️  Resetting databases...\n')

  for (const dbPath of databases) {
    if (existsSync(dbPath)) {
      try {
        await unlink(dbPath)
        console.log(`✅ Deleted: ${dbPath}`)
      } catch (err) {
        console.error(`❌ Failed to delete ${dbPath}:`, err)
        process.exit(1)
      }
    } else {
      console.log(`ℹ️  Not found (already clean): ${dbPath}`)
    }
  }

  console.log('\n✅ Databases reset complete!')
  console.log('\n📝 Next steps:')
  console.log('   1. Run migrations: npm run migrate && npm run migrate:blockchain')
  console.log('   2. Create participants (holder, issuer, verifier)')
  console.log('   3. Create DIDs for each participant')
  console.log('   4. Start using the wallet workflow')
}

resetDatabases().catch(err => {
  console.error('❌ Error resetting databases:', err)
  process.exit(1)
})

