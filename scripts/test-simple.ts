export {}

console.log('Test starting...')

try {
  console.log('Importing agent...')
  const { agent } = await import('../src/agent/index.js')
  console.log('Agent imported:', !!agent)

  console.log('Importing db...')
  const { dbConnection } = await import('../src/db/index.js')
  console.log('DB imported:', !!dbConnection)

  console.log('Importing getSigner...')
  const { getSigner } = await import('../src/security/signers/getSigner.js')
  console.log('getSigner imported')

  console.log('All imports successful!')
} catch (error) {
  console.error('Import error:', error)
}