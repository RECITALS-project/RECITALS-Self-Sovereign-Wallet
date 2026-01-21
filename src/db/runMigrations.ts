/**
 * Script to run application database migrations manually
 * Usage: node --loader ts-node/esm src/db/runMigrations.ts
 */
import { dbConnection } from './index.js'

async function runMigrations() {
  try {
    console.log('🔄 Initializing application database...')
    await dbConnection.initialize()
    console.log('✅ Application database connected')

    console.log('🔄 Running application migrations...')
    const migrations = await dbConnection.runMigrations()
    
    if (migrations.length === 0) {
      console.log('✅ No pending migrations - database is up to date')
    } else {
      console.log(`✅ Successfully ran ${migrations.length} migration(s):`)
      migrations.forEach(migration => {
        console.log(`   - ${migration.name}`)
      })
    }

    await dbConnection.destroy()
    console.log('✅ Database connection closed')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}

runMigrations()

