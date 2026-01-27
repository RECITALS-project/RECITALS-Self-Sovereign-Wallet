export {}

console.log('Test starting...')

try {
  console.log('Importing agent...')
  const { agent } = await import('../agent/index.js')
  console.log('✅ Agent imported:', !!agent)

  console.log('Importing db...')
  const { dbConnection } = await import('../db/index.js')
  console.log('✅ DB imported:', !!dbConnection)

  console.log('Importing keyGenerator...')
  const { generateSigningKey } = await import('../services/keyGenerator.js')
  console.log('✅ keyGenerator imported')

  console.log('Importing getSigner...')
  const { getSigner } = await import('../security/signers/getSigner.js')
  console.log('✅ getSigner imported')

  console.log('All imports successful!')
} catch (error) {
  console.error('Import error:', error)
}