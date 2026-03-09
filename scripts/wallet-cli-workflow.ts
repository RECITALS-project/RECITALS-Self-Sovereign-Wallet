import { webcrypto } from 'crypto'

// Ensure WebCrypto is available in Node CLI (for WebCryptoSigner)
if (!(globalThis as any).crypto) {
  ;(globalThis as any).crypto = webcrypto as any
}

/**
 * End-to-end wallet workflow test using a device-held key (HSM/TEE model).
 *
 * This script simulates what a real wallet client will do:
 * - Uses DeviceKeySigner (WebCryptoSigner here) to hold the private key
 * - Registers a holder DID via POST /dids/from-public-key
 * - Requests a VC via POST /request-vc
 * - Requests a presentation challenge from the verifier
 * - Builds a VP JWT on the "device" and submits it via POST /submit-vp
 * - Calls verifier /verify to check everything works
 *
 * Run (from project root, with services up on 3000–3003):
 *
 *   node --loader ts-node/esm scripts/wallet-cli-workflow.ts
 */

import { WebCryptoSigner } from '../src/wallet-client/WebCryptoSigner.js'
import { registerDidFromDeviceKey } from '../src/wallet-client/DidRegistration.js'
import { buildAndSubmitVp } from '../src/wallet-client/VpBuilder.js'

const sharedUrl = (process.env.SHARED_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const holderUrl = (process.env.HOLDER_URL ?? 'http://localhost:3001').replace(/\/$/, '')
const verifierUrl = (process.env.VERIFIER_URL ?? 'http://localhost:3003').replace(/\/$/, '')

type ParticipantRole = 'holder' | 'issuer' | 'verifier'

interface Participant {
  id: number
  title: string
  role: ParticipantRole
}

interface ListVcsResponse {
  count: number
  credentials: Array<{
    id: number
    type: string
    issuer: string
    subject: string
    jwt: string
  }>
}

interface PresentationRequestResponse {
  challenge: string
  domain: string
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`GET ${url} failed with status ${res.status}`)
  }
  return (await res.json()) as T
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  let json: unknown
  try {
    json = await res.json()
  } catch {
    json = null
  }

  if (!res.ok) {
    const message =
      json && typeof (json as { error?: string }).error === 'string'
        ? (json as { error: string }).error
        : `POST ${url} failed with status ${res.status}`
    throw new Error(message)
  }

  return json as T
}

async function ensureParticipant(title: string, role: ParticipantRole): Promise<Participant> {
  const participants = await getJson<Participant[]>(`${sharedUrl}/participants`)
  const existing = participants.find((p) => p.title === title && p.role === role)
  if (existing) return existing

  const created = await postJson<Participant>(`${sharedUrl}/participants`, { title, role })
  return created
}

async function main(): Promise<void> {
  console.log('=== Wallet CLI Workflow (device-held key) ===')
  console.log('Shared:', sharedUrl)
  console.log('Holder:', holderUrl)
  console.log('Verifier:', verifierUrl)
  console.log()

  // 1. Ensure participants exist
  console.log('1) Ensuring participants exist...')
  const holderParticipant = await ensureParticipant('Alice Holder', 'holder')
  const issuerParticipant = await ensureParticipant('Issuer Participant', 'issuer')
  const verifierParticipant = await ensureParticipant('Verifier Participant', 'verifier')
  console.log('   Holder participant id:', holderParticipant.id)
  console.log('   Issuer participant id:', issuerParticipant.id)
  console.log('   Verifier participant id:', verifierParticipant.id)
  console.log()

  // 2. Register holder DID from device key (HSM/TEE model)
  console.log('2) Registering holder DID from device key...')
  const signer = new WebCryptoSigner()
  const keyId = 'holder-key-1'

  await signer.getOrCreateKey(keyId)

  let holderDid: string
  try {
    const { did } = await registerDidFromDeviceKey(signer, {
      participantTitle: holderParticipant.title,
      keyId,
      sharedServiceBaseUrl: sharedUrl,
    })
    holderDid = did
    console.log('   Holder DID created:', holderDid)
  } catch (err) {
    // If DID already exists, the route will return 400; fetch existing DID instead
    console.warn('   DID registration failed, trying to read existing DID:', err instanceof Error ? err.message : String(err))
    const dids = await getJson<
      Array<{ value: string; participant_id: { id: number; title: string; role: ParticipantRole } }>
    >(`${sharedUrl}/dids`)
    const existing = dids.find((d) => d.participant_id.id === holderParticipant.id)
    if (!existing) {
      throw new Error('Holder DID not found after registration attempt')
    }
    holderDid = existing.value
    console.log('   Using existing holder DID:', holderDid)
  }
  console.log()

  // 2b. Ensure issuer and verifier have DIDs (server-managed via POST /dids on shared)
  console.log('2b) Ensuring issuer and verifier DIDs exist (POST /dids on shared)...')
  const dids = await getJson<
    Array<{ value: string; participant_id: { id: number; title: string; role: ParticipantRole } }>
  >(`${sharedUrl}/dids`)
  const hasIssuerDid = dids.some((d) => d.participant_id.id === issuerParticipant.id)
  const hasVerifierDid = dids.some((d) => d.participant_id.id === verifierParticipant.id)
  if (!hasIssuerDid) {
    await postJson(`${sharedUrl}/dids`, { participantTitle: issuerParticipant.title })
    console.log('   Issuer DID created')
  } else {
    console.log('   Issuer DID already exists')
  }
  if (!hasVerifierDid) {
    await postJson(`${sharedUrl}/dids`, { participantTitle: verifierParticipant.title })
    console.log('   Verifier DID created')
  } else {
    console.log('   Verifier DID already exists')
  }
  console.log()

  // 3. Request a VC for the holder
  console.log('3) Requesting VC for holder via /request-vc...')
  const requestVcBody = {
    type: 'MedicalLicenseCredential',
    subjectData: {
      name: 'Dr. Alice Smith',
      license: {
        licenseNumber: 'GR-2024-12345',
        status: 'active',
        issueDate: '2024-01-15',
        expiryDate: '2025-01-15',
        specialization: 'General Practice',
      },
    },
    issuerAlias: issuerParticipant.title,
  }

  await postJson<{ verifiableCredential: string }>(`${holderUrl}/request-vc`, requestVcBody)
  console.log('   VC requested and stored in holder wallet.')
  console.log()

  // 4. List VCs and pick one
  console.log('4) Listing VCs from holder wallet...')
  const list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
  if (!list.credentials.length) {
    throw new Error('No VCs found in holder wallet after request-vc')
  }
  const firstVc = list.credentials[0]
  console.log('   Using VC id:', firstVc.id, 'type:', firstVc.type)
  console.log()

  // 5. Request presentation challenge from verifier
  console.log('5) Requesting presentation challenge from verifier...')
  const presReq = await postJson<PresentationRequestResponse>(`${verifierUrl}/request`, {
    policyName: 'medicalLicensure',
  })
  console.log('   Challenge:', presReq.challenge)
  console.log('   Domain:', presReq.domain)
  console.log()

  // 6. Build VP on device and submit via /submit-vp
  console.log('6) Building VP with device-held key and submitting via /submit-vp...')
  const { vpJwt, responseStatus } = await buildAndSubmitVp(signer, {
    holderDid,
    keyId,
    headerKid: `${holderDid}#holder-key-1`,
    challenge: presReq.challenge,
    domain: presReq.domain,
    verifiableCredentials: [firstVc.jwt],
    submitUrl: `${holderUrl}/submit-vp`,
  })
  console.log('   VP JWT length:', vpJwt.length)
  console.log('   /submit-vp response status:', responseStatus)
  console.log()

  // 7. Verify VP with verifier
  console.log('7) Verifying VP with verifier...')
  const verifyRes = await postJson<{ result?: { verified?: boolean }; message?: string; error?: string }>(
    `${verifierUrl}/verify`,
    {
      verifiablePresentation: vpJwt,
      challenge: presReq.challenge,
      domain: presReq.domain,
    },
  )
  const verified = !!verifyRes.result?.verified
  console.log('   Verification result (verified):', verified)
  console.log()

  if (!verified) {
    throw new Error(`Verification failed: ${verifyRes.error ?? verifyRes.message ?? 'unknown error'}`)
  }

  console.log('=== Wallet CLI workflow completed successfully ===')
}

main().catch((err) => {
  console.error('Wallet CLI workflow failed:')
  console.error(err)
  process.exit(1)
})

