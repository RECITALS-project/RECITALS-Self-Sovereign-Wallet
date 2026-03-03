export {}

type JsonRecord = Record<string, unknown>

const sharedUrl = process.env.SHARED_URL || 'http://localhost:3000'
const holderUrl = process.env.HOLDER_URL || 'http://localhost:3001'
const issuerUrl = process.env.ISSUER_URL || 'http://localhost:3002'
const verifierUrl = process.env.VERIFIER_URL || 'http://localhost:3003'

const runId = new Date().toISOString().replace(/[:.]/g, '-')
const holderTitle = process.env.KPI_HOLDER || `KPI Compliance Holder ${runId}`
const issuerTitle = process.env.KPI_ISSUER || `KPI Compliance Issuer ${runId}`
const verifierTitle = process.env.KPI_VERIFIER || `KPI Compliance Verifier ${runId}`

type FetchResult = {
  status: number
  ok: boolean
  durationMs: number
  body?: JsonRecord
  text?: string
}

type ComplianceCheck = {
  event: string
  validated: boolean
  note: string
}

async function fetchJson(url: string, body?: JsonRecord, method = 'POST'): Promise<FetchResult> {
  const start = Date.now()
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const durationMs = Date.now() - start
  const text = await res.text()
  let parsed: JsonRecord | undefined
  try {
    parsed = text ? (JSON.parse(text) as JsonRecord) : undefined
  } catch {
    parsed = undefined
  }
  return { status: res.status, ok: res.ok, durationMs, body: parsed, text }
}

async function ensureParticipant(title: string, role: string): Promise<void> {
  const list = await fetchJson(`${sharedUrl}/participants`, undefined, 'GET')
  const participants = (list.body as { id: number; title: string; role: string }[] | undefined) || []
  if (participants.some(p => p.title === title)) return
  await fetchJson(`${sharedUrl}/participants`, { title, role })
}

async function ensureDid(participantTitle: string): Promise<string> {
  const dids = await fetchJson(`${sharedUrl}/dids`, undefined, 'GET')
  const didList = (dids.body as { value: string; participant_id?: { title: string } }[] | undefined) || []
  const existing = didList.find(d => d.participant_id?.title === participantTitle)
  if (existing) return existing.value
  const created = await fetchJson(`${sharedUrl}/dids`, { participantTitle })
  if (!created.ok || !created.body) {
    throw new Error(`Failed to create DID for ${participantTitle}: ${created.text}`)
  }
  return String(created.body.value)
}

function isBlocked(result: FetchResult): boolean {
  return !result.ok
}

async function main() {
  console.log('Running compliance KPI checks...')

  await ensureParticipant(holderTitle, 'holder')
  await ensureParticipant(issuerTitle, 'issuer')
  await ensureParticipant(verifierTitle, 'verifier')

  await ensureDid(holderTitle)
  await ensureDid(issuerTitle)
  await ensureDid(verifierTitle)

  const checks: ComplianceCheck[] = []

  // Data-access: issue-vc schema validation
  const invalidSchema = await fetchJson(`${issuerUrl}/issue-vc`, {
    type: 'MedicalLicenseCredential',
    subjectData: {
      id: 'did:example:bad',
      name: 'Dr. Invalid',
      license: {
        status: 'active',
        issueDate: '2024-01-15',
        expiryDate: '2025-01-15',
      },
    },
    issuerAlias: issuerTitle,
  })
  checks.push({
    event: 'issue-vc schema validation',
    validated: isBlocked(invalidSchema),
    note: isBlocked(invalidSchema) ? 'Rejected invalid schema' : 'Accepted invalid schema',
  })

  // Data-access: request-vc input validation
  const invalidRequest = await fetchJson(`${holderUrl}/request-vc`, {
    type: 'AgeCredential',
    subjectData: { age: 30 },
  })
  checks.push({
    event: 'request-vc required fields',
    validated: isBlocked(invalidRequest),
    note: isBlocked(invalidRequest) ? 'Rejected missing issuerAlias' : 'Accepted missing issuerAlias',
  })

  // Data-access: list-vcs access control (no auth in place)
  const listVcs = await fetchJson(`${holderUrl}/list-vcs`, undefined, 'GET')
  checks.push({
    event: 'list-vcs access control',
    validated: !listVcs.ok,
    note: listVcs.ok ? 'No access control (public)' : 'Access blocked',
  })

  // Prepare valid VC + challenge for presentation checks
  const vcResponse = await fetchJson(`${holderUrl}/request-vc`, {
    type: 'AgeCredential',
    subjectData: { age: 29 },
    issuerAlias: issuerTitle,
  })
  if (!vcResponse.ok) {
    throw new Error(`Failed to request VC: ${vcResponse.text}`)
  }

  const vcList = await fetchJson(`${holderUrl}/list-vcs`, undefined, 'GET')
  const vcId = String((vcList.body as any)?.credentials?.[0]?.id)
  if (!vcId || vcId === 'undefined') {
    throw new Error('Failed to get VC id for compliance checks')
  }

  const challengeResponse = await fetchJson(`${verifierUrl}/request`, { policyName: 'ageVerification' })
  if (!challengeResponse.ok) {
    throw new Error(`Failed to request challenge: ${challengeResponse.text}`)
  }
  const challenge = String(challengeResponse.body?.challenge)
  const domain = String(challengeResponse.body?.domain)

  // Data-access: present-vc ownership/exists validation
  const invalidPresent = await fetchJson(`${holderUrl}/present-vc`, {
    challenge,
    domain,
    vcIds: ['non-existent-id'],
  })
  checks.push({
    event: 'present-vc VC ownership/exists',
    validated: isBlocked(invalidPresent),
    note: isBlocked(invalidPresent) ? 'Rejected invalid VC id' : 'Accepted invalid VC id',
  })

  const vpResponse = await fetchJson(`${holderUrl}/present-vc`, {
    challenge,
    domain,
    vcIds: [vcId],
  })
  if (!vpResponse.ok) {
    throw new Error(`Failed to present VC: ${vpResponse.text}`)
  }
  const vpJwt = String(vpResponse.body?.verifiablePresentation)

  // Data-access: verify-vp replay protection
  const firstVerify = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: vpJwt,
    challenge,
    domain,
  })
  if (!firstVerify.ok) {
    throw new Error(`Failed to verify baseline VP: ${firstVerify.text}`)
  }
  const replay = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: vpJwt,
    challenge,
    domain,
  })
  checks.push({
    event: 'verify-vp replay protection',
    validated: isBlocked(replay),
    note: isBlocked(replay) ? 'Rejected replayed challenge' : 'Accepted replayed challenge',
  })

  // Data-access: delete-vc input validation
  const invalidDelete = await fetchJson(`${holderUrl}/delete-vc`, { ids: [] }, 'DELETE')
  checks.push({
    event: 'delete-vc input validation',
    validated: isBlocked(invalidDelete),
    note: isBlocked(invalidDelete) ? 'Rejected empty ids' : 'Accepted empty ids',
  })

  // Consent events (not implemented)
  checks.push({
    event: 'consent grant/revoke validation',
    validated: false,
    note: 'Consent events not implemented',
  })

  const total = checks.length
  const validated = checks.filter(c => c.validated).length
  const percent = total === 0 ? 0 : (validated / total) * 100

  console.log('--- Compliance KPI ---')
  for (const check of checks) {
    const status = check.validated ? '✅' : '❌'
    console.log(`${status} ${check.event} — ${check.note}`)
  }
  console.log(`Validated events: ${validated}/${total}`)
  console.log(`Compliance coverage: ${percent.toFixed(2)}%`)
  console.log('Note: baseline is estimated from current validations, without a policy engine.')
}

main().catch((err) => {
  console.error('Compliance KPI test failed:', err)
  process.exit(1)
})

