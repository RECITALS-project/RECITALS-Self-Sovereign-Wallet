import { dbConnection } from '../src/db/index.js'
import { PresentationChallenge } from '../src/db/entities/PresentationChallenge.js'

type JsonRecord = Record<string, unknown>

const sharedUrl = process.env.SHARED_URL || 'http://localhost:3000'
const holderUrl = process.env.HOLDER_URL || 'http://localhost:3001'
const issuerUrl = process.env.ISSUER_URL || 'http://localhost:3002'
const verifierUrl = process.env.VERIFIER_URL || 'http://localhost:3003'

const holderTitle = process.env.KPI_HOLDER || 'KPI Holder Security'
const issuerTitle = process.env.KPI_ISSUER || 'KPI Issuer Security'
const verifierTitle = process.env.KPI_VERIFIER || 'KPI Verifier Security'

type FetchResult = {
  status: number
  ok: boolean
  durationMs: number
  body?: JsonRecord
  text?: string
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
  if (participants.some(p => p.title === title)) {
    return
  }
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

async function expireChallenge(challenge: string): Promise<void> {
  if (!dbConnection.isInitialized) {
    await dbConnection.initialize()
  }
  const repo = dbConnection.getRepository(PresentationChallenge)
  const record = await repo.findOne({ where: { challenge } })
  if (!record) {
    throw new Error(`Challenge not found for expiration: ${challenge}`)
  }
  record.expires_at = new Date(Date.now() - 60 * 1000)
  await repo.save(record)
}

function tamperJwt(jwt: string): string {
  if (jwt.length < 10) return `${jwt}x`
  const last = jwt[jwt.length - 1]
  const replacement = last === 'a' ? 'b' : 'a'
  return `${jwt.slice(0, -1)}${replacement}`
}

function isBlocked(result: FetchResult): boolean {
  return !result.ok
}

function hasError(result: FetchResult, contains: string): boolean {
  const msg = String(result.body?.error || result.text || '')
  return msg.includes(contains)
}

async function main() {
  console.log('Running security KPI tests...')

  await ensureParticipant(holderTitle, 'holder')
  await ensureParticipant(issuerTitle, 'issuer')
  await ensureParticipant(verifierTitle, 'verifier')

  const holderDid = await ensureDid(holderTitle)
  await ensureDid(issuerTitle)
  await ensureDid(verifierTitle)

  const detectionTimes: number[] = []
  let injected = 0
  let detected = 0
  let mitigated = 0

  // 1) Invalid schema (issuer should reject)
  injected++
  const invalidSchema = await fetchJson(`${issuerUrl}/issue-vc`, {
    type: 'MedicalLicenseCredential',
    subjectData: {
      id: holderDid,
      name: 'Dr. Invalid',
      license: {
        status: 'active',
        issueDate: '2024-01-15',
        expiryDate: '2025-01-15',
      },
    },
    issuerAlias: issuerTitle,
  })
  if (isBlocked(invalidSchema)) {
    detected++
    detectionTimes.push(invalidSchema.durationMs)
    if (hasError(invalidSchema, 'schema') || hasError(invalidSchema, 'Credential data')) {
      mitigated++
    }
  }

  // 2) Invalid VC type (issuer should reject, but may not)
  injected++
  const invalidType = await fetchJson(`${issuerUrl}/issue-vc`, {
    type: 'UnknownCredential',
    subjectData: { id: holderDid, foo: 'bar' },
    issuerAlias: issuerTitle,
  })
  if (isBlocked(invalidType)) {
    detected++
    detectionTimes.push(invalidType.durationMs)
    mitigated++
  }

  // 3) Prepare valid VC and VP input
  const vcResponse = await fetchJson(`${holderUrl}/request-vc`, {
    type: 'AgeCredential',
    subjectData: { age: 29 },
    issuerAlias: issuerTitle,
  })
  if (!vcResponse.ok) {
    throw new Error(`Failed to request VC: ${vcResponse.text}`)
  }

  const listVcs = await fetchJson(`${holderUrl}/list-vcs`, undefined, 'GET')
  const vcId = String((listVcs.body as any)?.credentials?.[0]?.id)
  if (!vcId || vcId === 'undefined') {
    throw new Error('Failed to get VC id for VP test')
  }

  const challengeResponse = await fetchJson(`${verifierUrl}/request`, { policyName: 'ageVerification' })
  if (!challengeResponse.ok) {
    throw new Error(`Failed to request challenge: ${challengeResponse.text}`)
  }
  const challenge = String(challengeResponse.body?.challenge)
  const domain = String(challengeResponse.body?.domain)

  const vpResponse = await fetchJson(`${holderUrl}/present-vc`, {
    challenge,
    domain,
    vcIds: [vcId],
  })
  if (!vpResponse.ok) {
    throw new Error(`Failed to present VC: ${vpResponse.text}`)
  }
  const vpJwt = String(vpResponse.body?.verifiablePresentation)

  // 4) Tampered VP signature
  injected++
  const tampered = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: tamperJwt(vpJwt),
    challenge,
    domain,
  })
  if (isBlocked(tampered)) {
    detected++
    detectionTimes.push(tampered.durationMs)
    if (hasError(tampered, 'verification') || hasError(tampered, 'failed')) {
      mitigated++
    }
  }

  // 5) Replay with different VP (reuse challenge after success)
  const firstVerify = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: vpJwt,
    challenge,
    domain,
  })
  if (!firstVerify.ok) {
    throw new Error(`Failed to verify baseline VP: ${firstVerify.text}`)
  }
  const replayVp = await fetchJson(`${holderUrl}/present-vc`, {
    challenge,
    domain,
    vcIds: [vcId],
  })
  const replayJwt = String(replayVp.body?.verifiablePresentation || '')

  injected++
  const replay = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: replayJwt || vpJwt,
    challenge,
    domain,
  })
  if (isBlocked(replay)) {
    detected++
    detectionTimes.push(replay.durationMs)
    if (hasError(replay, 'already used') || hasError(replay, 'replay')) {
      mitigated++
    }
  }

  // 6) Wrong domain
  injected++
  const wrongDomain = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: vpJwt,
    challenge,
    domain: 'wrong.domain.local',
  })
  if (isBlocked(wrongDomain)) {
    detected++
    detectionTimes.push(wrongDomain.durationMs)
    if (hasError(wrongDomain, 'Invalid challenge') || hasError(wrongDomain, 'domain')) {
      mitigated++
    }
  }

  // 7) Invalid challenge (not issued)
  injected++
  const invalidChallenge = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: vpJwt,
    challenge: 'invalid-challenge',
    domain,
  })
  if (isBlocked(invalidChallenge)) {
    detected++
    detectionTimes.push(invalidChallenge.durationMs)
    if (hasError(invalidChallenge, 'Invalid challenge')) {
      mitigated++
    }
  }

  // 8) Expired challenge
  const expiredChallengeResponse = await fetchJson(`${verifierUrl}/request`, { policyName: 'ageVerification' })
  if (!expiredChallengeResponse.ok) {
    throw new Error(`Failed to request expired challenge: ${expiredChallengeResponse.text}`)
  }
  const expiredChallenge = String(expiredChallengeResponse.body?.challenge)
  const expiredDomain = String(expiredChallengeResponse.body?.domain)
  await expireChallenge(expiredChallenge)

  injected++
  const expired = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: vpJwt,
    challenge: expiredChallenge,
    domain: expiredDomain,
  })
  if (isBlocked(expired)) {
    detected++
    detectionTimes.push(expired.durationMs)
    if (hasError(expired, 'expired')) {
      mitigated++
    }
  }

  // 9) Malformed VP JWT
  injected++
  const malformed = await fetchJson(`${verifierUrl}/verify`, {
    verifiablePresentation: 'not-a-jwt',
    challenge,
    domain,
  })
  if (isBlocked(malformed)) {
    detected++
    detectionTimes.push(malformed.durationMs)
    if (hasError(malformed, 'verification') || hasError(malformed, 'failed')) {
      mitigated++
    }
  }

  // 10) Rate-limit / burst traffic (expect 429 if enforced)
  injected++
  const burstRequests = Array.from({ length: 20 }, () =>
    fetchJson(`${verifierUrl}/verify`, {
      verifiablePresentation: vpJwt,
      challenge: 'burst-invalid',
      domain,
    })
  )
  const burstResults = await Promise.all(burstRequests)
  const hasRateLimit = burstResults.some(r => r.status === 429)
  if (hasRateLimit) {
    detected++
    mitigated++
  }

  const detectionRate = injected === 0 ? 0 : (detected / injected) * 100
  const mitigationRate = detected === 0 ? 0 : (mitigated / detected) * 100
  const avgLatency = detectionTimes.length
    ? detectionTimes.reduce((a, b) => a + b, 0) / detectionTimes.length
    : 0
  const maxLatency = detectionTimes.length ? Math.max(...detectionTimes) : 0

  console.log('--- KPI Results ---')
  console.log(`Injected threats: ${injected}`)
  console.log(`Detected threats: ${detected}`)
  console.log(`Mitigations triggered: ${mitigated}`)
  console.log(`Detection rate: ${detectionRate.toFixed(2)}%`)
  console.log(`Mitigation rate: ${mitigationRate.toFixed(2)}%`)
  console.log(`Avg detection latency: ${Math.round(avgLatency)} ms`)
  console.log(`Max detection latency: ${Math.round(maxLatency)} ms`)
}

main().catch((err) => {
  console.error('Security KPI test failed:', err)
  process.exit(1)
})

