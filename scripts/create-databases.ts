/**
 * Create both SQLite database files and run migrations.
 * Use when starting fresh or after reset.
 *
 * - Local: npm run create:databases  → creates data/veramo.sqlite and data/blockchain.sqlite (project root)
 * - Docker: docker compose run --rm shared npm run create:databases  → creates files in volume at /app/data
 */
import { dbConnection, blockchainDbConnection } from '../src/db/index.js'

console.log('Database files:', (dbConnection.options as { database?: string }).database, '(app)')
console.log('              ', (blockchainDbConnection.options as { database?: string }).database, '(blockchain)')
console.log('')

async function main() {
  try {
    // 1. Application database
    console.log('🔄 Creating application database...')
    await dbConnection.initialize()
    console.log('✅ Application database connected')

    const queryRunner = dbConnection.createQueryRunner()
    try {
      const hasKey = await queryRunner.hasTable('key')
      const hasDidKey = await queryRunner.hasTable('did_key')
      if (hasKey && !hasDidKey) {
        const columns = await queryRunner.query(`PRAGMA table_info('key')`)
        const columnNames = new Set((columns as { name: string }[]).map((col) => col.name))
        if (columnNames.has('did')) {
          console.log('🔄 Renaming legacy key table to did_key...')
          await queryRunner.query(`ALTER TABLE "key" RENAME TO "did_key"`)
        }
      }
    } finally {
      await queryRunner.release()
    }

    console.log('🔄 Running application migrations...')
    const appMigrations = await dbConnection.runMigrations()
    console.log(appMigrations.length === 0 ? '✅ No pending app migrations' : `✅ Ran ${appMigrations.length} app migration(s)`)

    await dbConnection.destroy()
    console.log('✅ Application database closed')
    console.log('')

    // 2. Blockchain database
    console.log('🔄 Creating blockchain database...')
    await blockchainDbConnection.initialize()
    console.log('✅ Blockchain database connected')

    console.log('🔄 Running blockchain migrations...')
    const chainMigrations = await blockchainDbConnection.runMigrations()
    console.log(chainMigrations.length === 0 ? '✅ No pending blockchain migrations' : `✅ Ran ${chainMigrations.length} blockchain migration(s)`)

    await blockchainDbConnection.destroy()
    console.log('✅ Blockchain database closed')
    console.log('')
    console.log('✅ Both database files created and migrated.')
    process.exit(0)
  } catch (err) {
    console.error('❌ Failed to create databases:', err)
    process.exit(1)
  }
}

main()
