/**
 * Script to run blockchain database migrations manually
 * Usage: node --loader ts-node/esm src/db/runBlockchainMigrations.ts
 */
import { blockchainDbConnection } from './index.js'

async function runMigrations() {
  try {
    console.log('🔄 Initializing blockchain database...')
    await blockchainDbConnection.initialize()
    console.log('✅ Blockchain database connected')

    console.log('🔄 Running blockchain migrations...')
    const migrations = await blockchainDbConnection.runMigrations()
    
    if (migrations.length === 0) {
      console.log('✅ No pending migrations - database is up to date')
    } else {
      console.log(`✅ Successfully ran ${migrations.length} migration(s):`)
      migrations.forEach(migration => {
        console.log(`   - ${migration.name}`)
      })
    }

    await blockchainDbConnection.destroy()
    console.log('✅ Database connection closed')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

runMigrations()

