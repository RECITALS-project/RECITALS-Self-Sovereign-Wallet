/**
 * Script to run application database migrations manually
 * Usage: node --loader ts-node/esm src/db/runMigrations.ts
 */
import util from 'util'

function logFatalError(err: unknown, origin: string) {
  const formatted = err instanceof Error ? err.stack || err.message : util.inspect(err, { depth: 5 })
  console.error(`❌ ${origin}`, formatted)
}

process.on('uncaughtException', (err) => logFatalError(err, 'Uncaught exception'))
process.on('unhandledRejection', (err) => logFatalError(err, 'Unhandled rejection'))

async function runMigrations() {
  try {
    const { dbConnection } = await import('./index.js')
    console.log('🔄 Initializing application database...')
    await dbConnection.initialize()
    console.log('✅ Application database connected')

    const queryRunner = dbConnection.createQueryRunner()
    try {
      const hasKey = await queryRunner.hasTable('key')
      const hasDidKey = await queryRunner.hasTable('did_key')
      if (hasKey && !hasDidKey) {
        const columns = await queryRunner.query(`PRAGMA table_info('key')`)
        const columnNames = new Set(columns.map((col: any) => col.name))
        if (columnNames.has('did')) {
          console.log('🔄 Renaming legacy key table to did_key...')
          await queryRunner.query(`ALTER TABLE "key" RENAME TO "did_key"`)
        }
      }
    } finally {
      await queryRunner.release()
    }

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

