/**
 * Shared database initialization utility
 * Ensures both application and blockchain databases are properly initialized
 */
import { dbConnection, blockchainDbConnection } from './index.js'

export interface DatabaseInitOptions {
  initializeBlockchain?: boolean
  runBlockchainMigrations?: boolean
  runAppMigrations?: boolean
}

/**
 * Initialize both application and blockchain databases
 * @param options Configuration options
 * @returns Promise that resolves when both databases are ready
 */
export async function initializeDatabases(
  options: DatabaseInitOptions = {}
): Promise<void> {
  const {
    initializeBlockchain = true,
    runBlockchainMigrations = true,
    runAppMigrations = false,
  } = options

  try {
    // Initialize application database
    if (!dbConnection.isInitialized) {
      await dbConnection.initialize()
      console.log('✅ Application database connected')
    }
    if (runAppMigrations) {
      await dbConnection.runMigrations()
      console.log('✅ Application migrations completed')
    }

    // Initialize blockchain database if requested
    if (initializeBlockchain && !blockchainDbConnection.isInitialized) {
      await blockchainDbConnection.initialize()
      console.log('✅ Blockchain database connected')

      // Run migrations if requested
      if (runBlockchainMigrations) {
        await blockchainDbConnection.runMigrations()
        console.log('✅ Blockchain migrations completed')
      }
    }
  } catch (err) {
    console.error('❌ Failed to initialize databases', err)
    throw err
  }
}

/**
 * Close all database connections
 * Useful for graceful shutdown
 */
export async function closeDatabases(): Promise<void> {
  try {
    if (dbConnection.isInitialized) {
      await dbConnection.destroy()
      console.log('✅ Application database closed')
    }

    if (blockchainDbConnection.isInitialized) {
      await blockchainDbConnection.destroy()
      console.log('✅ Blockchain database closed')
    }
  } catch (err) {
    console.error('❌ Error closing databases', err)
    throw err
  }
}

