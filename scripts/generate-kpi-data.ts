import { dbConnection } from '../src/db/index.js'
import { VerifiableCredential } from '../src/db/entities/VerifiableCredential.js'

type ParticipantRole = 'holder' | 'issuer'

const sharedUrl = process.env.SHARED_URL || 'http://localhost:3000'
const issuerUrl = process.env.ISSUER_URL || 'http://localhost:3002'

const holderCount = Number(process.env.KPI_HOLDERS || 5)
const issuerCount = Number(process.env.KPI_ISSUERS || 2)
const vcsPerHolder = Number(process.env.KPI_VCS_PER_HOLDER || 3)

const runId = new Date().toISOString().replace(/[:.]/g, '-')

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`POST ${url} failed: ${res.status} ${text}`)
  }
  return res.json() as Promise<T>
}

async function createParticipant(title: string, role: ParticipantRole) {
  return postJson<{ id: number; title: string; role: string }>(
    `${sharedUrl}/participants`,
    { title, role }
  )
}

async function createDid(participantTitle: string) {
  return postJson<{ value: string }>(`${sharedUrl}/dids`, { participantTitle })
}

function buildSubjectData(type: string, holderDid: string, index: number) {
  if (type === 'AgeCredential') {
    return {
      id: holderDid,
      age: 18 + (index % 50),
      dateOfBirth: `19${70 + (index % 20)}-01-15`,
    }
  }

  return {
    id: holderDid,
    name: `Dr. KPI Holder ${index}`,
    license: {
      licenseNumber: `GR-2024-${String(10000 + index).padStart(5, '0')}`,
      status: 'active',
      issueDate: '2024-01-15',
      expiryDate: '2025-01-15',
      specialization: index % 2 === 0 ? 'General Practice' : 'Neurology',
    },
  }
}

function pick<T>(items: T[], index: number): T {
  return items[index % items.length]
}

async function main() {
  console.log('Generating KPI baseline data...')
  console.log(`Holders: ${holderCount}, Issuers: ${issuerCount}, VCs per holder: ${vcsPerHolder}`)

  const issuerTitles: string[] = []
  const holderDids: string[] = []

  for (let i = 0; i < issuerCount; i++) {
    const title = `KPI Issuer ${i + 1} ${runId}`
    await createParticipant(title, 'issuer')
    await createDid(title)
    issuerTitles.push(title)
  }

  for (let i = 0; i < holderCount; i++) {
    const title = `KPI Holder ${i + 1} ${runId}`
    await createParticipant(title, 'holder')
    const did = await createDid(title)
    holderDids.push(did.value)
  }

  if (!dbConnection.isInitialized) {
    await dbConnection.initialize()
  }

  const vcRepo = dbConnection.getRepository(VerifiableCredential)
  const types = ['MedicalLicenseCredential', 'AgeCredential']
  let counter = 0

  for (const holderDid of holderDids) {
    for (let i = 0; i < vcsPerHolder; i++) {
      const type = pick(types, counter)
      const issuerAlias = pick(issuerTitles, counter)
      const subjectData = buildSubjectData(type, holderDid, counter)

      const issuerResponse = await postJson<{ verifiableCredential: string }>(
        `${issuerUrl}/issue-vc`,
        { type, subjectData, issuerAlias }
      )

      const vcJwt = issuerResponse.verifiableCredential
      const payload = JSON.parse(
        Buffer.from(vcJwt.split('.')[1], 'base64url').toString()
      ) as { iss?: string }

      const createdAt = new Date(Date.now() - (counter % 10) * 24 * 60 * 60 * 1000)
      const record = vcRepo.create({
        type,
        issuer: payload.iss || issuerAlias,
        subject: holderDid,
        jwt: vcJwt,
      })
      record.created_at = createdAt
      record.updated_at = createdAt

      await vcRepo.save(record)
      counter++
    }
  }

  console.log(`Created ${counter} VCs with varied holders, issuers, types, and days.`)

  await dbConnection.destroy()
  console.log('Done.')
}

main().catch((err) => {
  console.error('Failed to generate KPI baseline data:', err)
  process.exit(1)
})

