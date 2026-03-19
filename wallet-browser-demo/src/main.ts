import './style.css'
import { WebCryptoSignerBrowser } from './wallet/WebCryptoSignerBrowser'
import { registerDidFromDeviceKey } from './wallet/DidRegistration'
import { buildAndSubmitVp } from './wallet/VpBuilder'

// Use 127.0.0.1 so the browser can reach the backend (avoids localhost resolution issues e.g. WSL + Windows)
const sharedUrl = 'http://127.0.0.1:3000'.replace(/\/$/, '')
const holderUrl = 'http://127.0.0.1:3001'.replace(/\/$/, '')
const verifierUrl = 'http://127.0.0.1:3003'.replace(/\/$/, '')

type ParticipantRole = 'holder' | 'issuer' | 'verifier'

interface Participant {
  id: number
  title: string
  role: ParticipantRole
}

interface CredentialItem {
  id: string
  type: string
  issuer: string
  subject: string
  jwt: string
  vcData?: {
    credentialSubject?: Record<string, unknown>
    type?: string | string[]
    [key: string]: unknown
  }
}

interface ListVcsResponse {
  count: number
  credentials: CredentialItem[]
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

async function deleteJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'DELETE',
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
        : `DELETE ${url} failed with status ${res.status}`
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

const app = document.querySelector<HTMLDivElement>('#app')!

app.innerHTML = `
  <div class="wallet-shell">
    <header class="wallet-header">
      <div class="wallet-title">
        <span class="wallet-badge">Demo</span>
        <h1>Recitals Wallet</h1>
        <p>Self-sovereign wallet running in your browser (device-held key).</p>
      </div>
      <div class="wallet-header-actions">
        <button id="receive-credential-button" class="wallet-primary wallet-primary-ghost">
          Receive credential
        </button>
        <button id="present-credential-button" class="wallet-primary">
          Present credential
        </button>
      </div>
      <div class="wallet-backends">
        <h2>Connected services</h2>
        <ul>
          <li><span>Shared</span><code>${sharedUrl}</code></li>
          <li><span>Holder</span><code>${holderUrl}</code></li>
          <li><span>Verifier</span><code>${verifierUrl}</code></li>
        </ul>
      </div>
    </header>

    <nav class="wallet-nav">
      <button class="wallet-tab wallet-tab-active" data-tab="overview">Overview</button>
      <button class="wallet-tab" data-tab="credentials">Credentials</button>
      <button class="wallet-tab" data-tab="present">Present</button>
      <button class="wallet-tab" data-tab="activity">Activity</button>
      <button class="wallet-tab" data-tab="dev">Dev tools</button>
    </nav>

    <!-- Overview -->
    <section id="tab-overview" class="wallet-main wallet-tab-panel wallet-tab-panel-active">
      <section class="wallet-card">
        <div class="wallet-card-header">
          <div>
            <h2>Holder identity</h2>
            <p>Participant: <strong>Alice Holder</strong></p>
            <p class="wallet-meta">
              DID: <span id="identity-did">Not yet registered</span>
            </p>
            <p class="wallet-meta">
              Device key: <code id="identity-key">holder-key-1</code> (stored in this browser)
            </p>
          </div>
        </div>
        <div class="wallet-card-body">
          <ul class="wallet-steps">
            <li><span class="dot"></span><span id="summary-credentials">0 credentials stored.</span></li>
            <li><span class="dot"></span><span id="summary-last-presentation">No presentations yet.</span></li>
          </ul>
        </div>
      </section>
    </section>

    <!-- Credentials -->
    <section id="tab-credentials" class="wallet-tab-panel">
      <div class="credentials-pane">
        <div class="credentials-pane-header">
          <h2>Credentials</h2>
          <p><span id="credentials-count">0</span> stored in this wallet.</p>
        </div>
        <div id="credentials-list" class="credentials-list">
          <div class="credentials-list-empty">No credentials yet. Use Receive credential to add one.</div>
        </div>
      </div>
    </section>

    <!-- Credential detail modal -->
    <div id="credential-detail-modal" class="wallet-modal" aria-hidden="true">
      <div class="wallet-modal-backdrop"></div>
      <div class="wallet-modal-panel credential-detail-panel">
        <div class="wallet-modal-header">
          <h2 id="credential-detail-title">Credential details</h2>
          <button type="button" id="credential-detail-close" class="wallet-modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="wallet-modal-body">
          <dl class="wallet-details" id="credential-detail-body"></dl>
        </div>
        <div class="wallet-modal-footer">
          <button type="button" id="credential-detail-close-btn" class="wallet-primary wallet-primary-ghost">Close</button>
        </div>
      </div>
    </div>

    <!-- Present -->
    <section id="tab-present" class="wallet-main wallet-tab-panel">
      <section class="wallet-card">
        <div class="wallet-card-header">
          <div>
            <h2>Present credential</h2>
            <p>Select a credential and share it with the verifier.</p>
          </div>
        </div>
        <div class="wallet-card-body">
          <p class="wallet-meta">For this demo, the wallet will request a medical license credential (if needed) and present it to the verifier.</p>
          <button id="present-button" class="wallet-primary">
            Present medical license
          </button>
        </div>
      </section>
    </section>

    <!-- Activity -->
    <section id="tab-activity" class="wallet-main wallet-tab-panel">
      <section class="wallet-activity">
        <div class="wallet-activity-header">
          <h2>Activity log</h2>
          <p>Detailed technical steps and errors.</p>
        </div>
        <pre id="log" class="wallet-log"></pre>
      </section>

      <section class="wallet-secondary">
        <div class="wallet-pane">
          <div class="wallet-pane-header">
            <h2>Presentations</h2>
            <p>Recent verifications by verifiers.</p>
          </div>
          <ul id="connections-list" class="wallet-list">
            <li class="wallet-list-empty">No presentations yet.</li>
          </ul>
        </div>
      </section>
    </section>

    <!-- Dev tools -->
    <section id="tab-dev" class="wallet-main wallet-tab-panel">
      <section class="wallet-pane">
        <div class="wallet-pane-header">
          <h2>Developer tools</h2>
          <p>Run the full end-to-end demo workflow for diagnostics.</p>
        </div>
        <button id="run-workflow" class="wallet-primary">
          Run full demo workflow
        </button>
        <p class="wallet-meta">
          This will ensure participants and DIDs, request a VC, build a VP with the device-held key, submit, and verify.
        </p>
      </section>
    </section>

    <!-- Receive credential modal -->
    <div id="receive-credential-modal" class="wallet-modal" aria-hidden="true">
      <div class="wallet-modal-backdrop"></div>
      <div class="wallet-modal-panel">
        <div class="wallet-modal-header">
          <h2>Receive credential</h2>
          <button type="button" id="receive-modal-close" class="wallet-modal-close" aria-label="Close">&times;</button>
        </div>
        <div class="wallet-modal-body">
          <div id="receive-step-1" class="receive-step">
            <p class="wallet-meta">Choose the type of credential you want to receive.</p>
            <div class="receive-type-options">
              <label class="receive-type-option">
                <input type="radio" name="credential-type" value="MedicalLicenseCredential" />
                <span>Medical license</span>
                <small>License from a health authority</small>
              </label>
              <label class="receive-type-option">
                <input type="radio" name="credential-type" value="AgeCredential" />
                <span>Age credential</span>
                <small>Age verification</small>
              </label>
            </div>
          </div>
          <div id="receive-step-2" class="receive-step" hidden>
            <div id="receive-form-medical" class="receive-form-wrapper receive-form-medical" hidden>
              <h3 class="receive-form-title">Medical license details</h3>
              <p class="wallet-meta">Enter the professional and license information for the credential.</p>
              <div class="receive-form">
                <label>Full name <input type="text" id="rc-name" placeholder="Dr. Alice Smith" /></label>
                <label>License number <input type="text" id="rc-licenseNumber" placeholder="GR-2024-12345" pattern="[A-Z]{2}-[0-9]{4}-[0-9]{5}" title="Format: XX-YYYY-ZZZZZ" /></label>
                <label>Status
                  <select id="rc-status">
                    <option value="active">active</option>
                    <option value="suspended">suspended</option>
                    <option value="revoked">revoked</option>
                    <option value="expired">expired</option>
                  </select>
                </label>
                <label>Issue date <input type="date" id="rc-issueDate" value="2024-01-15" /></label>
                <label>Expiry date <input type="date" id="rc-expiryDate" value="2025-01-15" /></label>
                <label>Specialization <input type="text" id="rc-specialization" placeholder="General Practice" /></label>
              </div>
            </div>
            <div id="receive-form-age" class="receive-form-wrapper receive-form-age" hidden>
              <h3 class="receive-form-title">Age verification details</h3>
              <p class="wallet-meta">Enter your age. Date of birth is optional.</p>
              <div class="receive-form">
                <label>Age (years) <input type="number" id="rc-age" min="0" max="150" placeholder="30" /></label>
                <label>Date of birth (optional) <input type="date" id="rc-dateOfBirth" /></label>
              </div>
            </div>
          </div>
          <div id="receive-step-3" class="receive-step" hidden>
            <p class="wallet-meta">Review and accept. The issuer will create the credential for this wallet.</p>
            <dl class="wallet-details" id="receive-review"></dl>
          </div>
        </div>
        <div class="wallet-modal-footer">
          <button type="button" id="receive-modal-cancel" class="wallet-primary wallet-primary-ghost">Cancel</button>
          <button type="button" id="receive-modal-back" class="wallet-primary wallet-primary-ghost" hidden>Back</button>
          <button type="button" id="receive-modal-next" class="wallet-primary">Next</button>
          <button type="button" id="receive-modal-accept" class="wallet-primary" hidden>Accept and receive credential</button>
        </div>
      </div>
    </div>
  </div>
`

const logEl = document.getElementById('log') as HTMLPreElement
const identityDidEl = document.getElementById('identity-did') as HTMLElement | null
const identityKeyEl = document.getElementById('identity-key') as HTMLElement | null
const credentialsCountEl = document.getElementById('credentials-count') as HTMLElement | null
const credentialsListEl = document.getElementById('credentials-list') as HTMLDivElement | null
const connectionsListEl = document.getElementById('connections-list') as HTMLUListElement | null
const summaryCredentialsEl = document.getElementById('summary-credentials') as HTMLElement | null
const summaryLastPresentationEl = document.getElementById('summary-last-presentation') as HTMLElement | null
const receiveCredentialButton = document.getElementById('receive-credential-button') as HTMLButtonElement | null
const presentCredentialHeaderButton = document.getElementById(
  'present-credential-button',
) as HTMLButtonElement | null

const tabButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.wallet-tab[data-tab]'))
const tabPanels = Array.from(document.querySelectorAll<HTMLElement>('.wallet-tab-panel'))

function switchTab(tabId: string): void {
  for (const btn of tabButtons) {
    const active = btn.dataset.tab === tabId
    btn.classList.toggle('wallet-tab-active', active)
  }
  for (const panel of tabPanels) {
    const active = panel.id === `tab-${tabId}`
    panel.classList.toggle('wallet-tab-panel-active', active)
  }
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const tabId = btn.dataset.tab
    if (tabId) {
      switchTab(tabId)
    }
  })
})

function log(msg: string) {
  logEl.textContent += msg + '\n'
}

function setText(el: HTMLElement | null, text: string): void {
  if (el) {
    el.textContent = text
  }
}

function truncateDid(did: string, maxLen = 28): string {
  if (did.length <= maxLen) return did
  return did.slice(0, 12) + '…' + did.slice(-12)
}

function openCredentialDetail(cred: CredentialItem): void {
  const modal = document.getElementById('credential-detail-modal') as HTMLElement
  const titleEl = document.getElementById('credential-detail-title') as HTMLElement
  const bodyEl = document.getElementById('credential-detail-body') as HTMLElement
  if (!modal || !titleEl || !bodyEl) return
  titleEl.textContent = cred.type
  const rows: string[] = []
  rows.push(`<div><dt>Type</dt><dd>${cred.type}</dd></div>`)
  rows.push(`<div><dt>Issuer</dt><dd><code class="credential-did">${cred.issuer}</code></dd></div>`)
  rows.push(`<div><dt>Subject</dt><dd><code class="credential-did">${truncateDid(cred.subject, 40)}</code></dd></div>`)
  rows.push(`<div><dt>VC id</dt><dd><code>${cred.id}</code></dd></div>`)
  if (cred.vcData?.credentialSubject && typeof cred.vcData.credentialSubject === 'object') {
    const sub = cred.vcData.credentialSubject as Record<string, unknown>
    const keys = Object.keys(sub).filter((k) => k !== 'id')
    for (const k of keys) {
      const v = sub[k]
      const label = k.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
        rows.push(`<div><dt>${label}</dt><dd><pre class="credential-claim-json">${JSON.stringify(v, null, 2)}</pre></dd></div>`)
      } else {
        rows.push(`<div><dt>${label}</dt><dd>${escapeHtml(String(v))}</dd></div>`)
      }
    }
  }
  bodyEl.innerHTML = rows.join('')
  modal.classList.add('wallet-modal-open')
  modal.setAttribute('aria-hidden', 'false')
}

function escapeHtml(s: string): string {
  const div = document.createElement('div')
  div.textContent = s
  return div.innerHTML
}

function closeCredentialDetail(): void {
  const modal = document.getElementById('credential-detail-modal') as HTMLElement
  if (modal) {
    modal.classList.remove('wallet-modal-open')
    modal.setAttribute('aria-hidden', 'true')
  }
}

async function deleteCredential(id: string): Promise<void> {
  if (!confirm('Remove this credential from your wallet? This cannot be undone.')) return
  await deleteJson<{ deletedIds: string[] }>(`${holderUrl}/delete-vc`, { ids: [id] })
  const list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
  renderCredentials(list)
  closeCredentialDetail()
}

function renderCredentials(list: ListVcsResponse): void {
  if (!credentialsListEl || !credentialsCountEl) return
  setText(credentialsCountEl, String(list.count))
  if (summaryCredentialsEl) {
    summaryCredentialsEl.textContent =
      list.count === 1 ? '1 credential stored.' : `${list.count} credentials stored.`
  }

  credentialsListEl.innerHTML = ''
  credentialsListEl.className = 'credentials-list'
  if (!list.credentials.length) {
    const empty = document.createElement('div')
    empty.className = 'credentials-list-empty'
    empty.textContent = 'No credentials yet. Use Receive credential to add one.'
    credentialsListEl.appendChild(empty)
    return
  }

  for (const cred of list.credentials) {
    const card = document.createElement('div')
    card.className = 'credential-card'
    card.innerHTML = `
      <div class="credential-card-main">
        <div class="credential-card-type">${cred.type}</div>
        <div class="credential-card-issuer">Issuer: <code>${truncateDid(cred.issuer)}</code></div>
        <div class="credential-card-id">ID: <code>${cred.id.slice(0, 8)}…</code></div>
      </div>
      <div class="credential-card-actions">
        <button type="button" class="credential-btn credential-btn-view">View details</button>
        <button type="button" class="credential-btn credential-btn-delete">Delete</button>
      </div>
    `
    const viewBtn = card.querySelector('.credential-btn-view') as HTMLButtonElement
    const deleteBtn = card.querySelector('.credential-btn-delete') as HTMLButtonElement
    viewBtn?.addEventListener('click', () => openCredentialDetail(cred))
    deleteBtn?.addEventListener('click', () => deleteCredential(cred.id))
    credentialsListEl.appendChild(card)
  }
}

function appendConnectionEntry(description: string): void {
  if (!connectionsListEl) return

  // Remove "empty" placeholder if present
  const empty = connectionsListEl.querySelector('.wallet-list-empty')
  if (empty) {
    empty.remove()
  }

  const li = document.createElement('li')
  li.className = 'wallet-list-item'
  li.textContent = description
  connectionsListEl.appendChild(li)

  if (summaryLastPresentationEl) {
    summaryLastPresentationEl.textContent = description
  }
}

async function ensureParticipantsAndDids(signer: WebCryptoSignerBrowser, keyId: string): Promise<{
  holderParticipant: Participant
  issuerParticipant: Participant
  verifierParticipant: Participant
  holderDid: string
}> {
  setText(identityKeyEl, keyId)

  const holderParticipant = await ensureParticipant('Alice Holder', 'holder')
  const issuerParticipant = await ensureParticipant('Issuer Participant', 'issuer')
  const verifierParticipant = await ensureParticipant('Verifier Participant', 'verifier')

  await signer.getOrCreateKey(keyId)

  let holderDid: string
  try {
    const { did } = await registerDidFromDeviceKey(signer, {
      participantTitle: holderParticipant.title,
      keyId,
      sharedServiceBaseUrl: sharedUrl,
    })
    holderDid = did
  } catch {
    const dids = await getJson<
      Array<{ value: string; participant_id: { id: number; title: string; role: ParticipantRole } }>
    >(`${sharedUrl}/dids`)
    const existing = dids.find((d) => d.participant_id.id === holderParticipant.id)
    if (!existing) {
      throw new Error('Holder DID not found after registration attempt')
    }
    holderDid = existing.value
  }
  setText(identityDidEl, holderDid)

  const dids = await getJson<
    Array<{ value: string; participant_id: { id: number; title: string; role: ParticipantRole } }>
  >(`${sharedUrl}/dids`)
  const hasIssuerDid = dids.some((d) => d.participant_id.id === issuerParticipant.id)
  const hasVerifierDid = dids.some((d) => d.participant_id.id === verifierParticipant.id)
  if (!hasIssuerDid) {
    await postJson(`${sharedUrl}/dids`, { participantTitle: issuerParticipant.title })
  }
  if (!hasVerifierDid) {
    await postJson(`${sharedUrl}/dids`, { participantTitle: verifierParticipant.title })
  }

  return { holderParticipant, issuerParticipant, verifierParticipant, holderDid }
}

async function loadInitialState(): Promise<void> {
  const signer = new WebCryptoSignerBrowser()
  const keyId = 'holder-key-1'

  try {
    const { holderDid } = await ensureParticipantsAndDids(signer, keyId)
    setText(identityDidEl, holderDid)
  } catch (e) {
    log(`Failed to initialize identity: ${e instanceof Error ? e.message : String(e)}`)
  }

  try {
    const list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
    renderCredentials(list)
  } catch (e) {
    log(`Failed to load credentials: ${e instanceof Error ? e.message : String(e)}`)
  }
}

async function receiveCredential(): Promise<void> {
  switchTab('activity')
  logEl.textContent = ''
  log('=== Receive credential (Medical License) ===')

  const signer = new WebCryptoSignerBrowser()
  const keyId = 'holder-key-1'

  const { issuerParticipant } = await ensureParticipantsAndDids(signer, keyId)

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
  log('   VC requested and stored in holder wallet.')

  const list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
  renderCredentials(list)
  log('=== Receive credential completed ===')
}

async function presentMedicalLicense(): Promise<void> {
  switchTab('activity')
  logEl.textContent = ''
  log('=== Present credential (Medical License) ===')

  const signer = new WebCryptoSignerBrowser()
  const keyId = 'holder-key-1'

  const { holderDid } = await ensureParticipantsAndDids(signer, keyId)

  let list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
  if (!list.credentials.length) {
    log('No credentials found, requesting one first...')
    await receiveCredential()
    list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
    if (!list.credentials.length) {
      throw new Error('No credentials available for presentation')
    }
  }

  renderCredentials(list)
  const firstVc = list.credentials[0]
  log(`Using VC id: ${firstVc.id} type: ${firstVc.type}`)

  const presReq = await postJson<PresentationRequestResponse>(`${verifierUrl}/request`, {
    policyName: 'medicalLicensure',
  })
  log(`Challenge: ${presReq.challenge}`)
  log(`Domain: ${presReq.domain}`)
  appendConnectionEntry(`Requested presentation challenge from verifier (${presReq.domain}).`)

  const { vpJwt, responseStatus } = await buildAndSubmitVp(signer, {
    holderDid,
    keyId,
    headerKid: `${holderDid}#holder-key-1`,
    challenge: presReq.challenge,
    domain: presReq.domain,
    verifiableCredentials: [firstVc.jwt],
    submitUrl: `${holderUrl}/submit-vp`,
  })
  log(`VP JWT length: ${vpJwt.length}`)
  log(`/submit-vp response status: ${responseStatus}`)

  const verifyRes = await postJson<{ result?: { verified?: boolean }; message?: string; error?: string }>(
    `${verifierUrl}/verify`,
    {
      verifiablePresentation: vpJwt,
      challenge: presReq.challenge,
      domain: presReq.domain,
    },
  )
  const verified = !!verifyRes.result?.verified
  log(`Verification result (verified): ${verified}`)

  appendConnectionEntry(
    verified ? '✅ Presentation verified successfully by verifier.' : '❌ Presentation verification failed.',
  )

  if (!verified) {
    throw new Error(`Verification failed: ${verifyRes.error ?? verifyRes.message ?? 'unknown error'}`)
  }

  log('=== Presentation completed successfully ===')
}

// Dev tools: full demo workflow reuses receive + present
document.getElementById('run-workflow')!.addEventListener('click', async () => {
  try {
    await receiveCredential()
    await presentMedicalLicense()
  } catch (e) {
    log(`Workflow failed: ${e instanceof Error ? e.message : String(e)}`)
  }
})

document.getElementById('present-button')!.addEventListener('click', async () => {
  try {
    await presentMedicalLicense()
  } catch (e) {
    log(`Presentation failed: ${e instanceof Error ? e.message : String(e)}`)
  }
})

// --- Receive credential modal ---
const ISSUER_ALIAS = 'Issuer Participant'

const modalEl = document.getElementById('receive-credential-modal') as HTMLElement | null
const modalCloseBtn = document.getElementById('receive-modal-close') as HTMLButtonElement | null
const modalCancelBtn = document.getElementById('receive-modal-cancel') as HTMLButtonElement | null
const modalBackBtn = document.getElementById('receive-modal-back') as HTMLButtonElement | null
const modalNextBtn = document.getElementById('receive-modal-next') as HTMLButtonElement | null
const modalAcceptBtn = document.getElementById('receive-modal-accept') as HTMLButtonElement | null
const receiveReviewEl = document.getElementById('receive-review') as HTMLElement | null

let receiveStep = 1
let selectedType: 'MedicalLicenseCredential' | 'AgeCredential' = 'MedicalLicenseCredential'

function openReceiveModal(): void {
  if (!modalEl) return
  receiveStep = 1
  selectedType = 'MedicalLicenseCredential'
  ;(document.querySelector('input[name="credential-type"][value="MedicalLicenseCredential"]') as HTMLInputElement)?.click()
  modalEl.classList.add('wallet-modal-open')
  modalEl.setAttribute('aria-hidden', 'false')
  showReceiveStep(1)
}

function closeReceiveModal(): void {
  if (!modalEl) return
  modalEl.classList.remove('wallet-modal-open')
  modalEl.setAttribute('aria-hidden', 'true')
}

function showReceiveStep(step: number): void {
  receiveStep = step
  document.querySelectorAll('.receive-step').forEach((el, i) => {
    ;(el as HTMLElement).hidden = i + 1 !== step
  })
  const formMedical = document.getElementById('receive-form-medical')!
  const formAge = document.getElementById('receive-form-age')!
  formMedical.hidden = step !== 2 || selectedType !== 'MedicalLicenseCredential'
  formAge.hidden = step !== 2 || selectedType !== 'AgeCredential'
  modalBackBtn!.hidden = step === 1
  modalNextBtn!.hidden = step === 3
  modalAcceptBtn!.hidden = step !== 3
  if (step === 3) {
    renderReceiveReview()
  }
}

function getSelectedCredentialType(): 'MedicalLicenseCredential' | 'AgeCredential' {
  const radio = document.querySelector('input[name="credential-type"]:checked') as HTMLInputElement
  return (radio?.value === 'AgeCredential' ? 'AgeCredential' : 'MedicalLicenseCredential') as
    | 'MedicalLicenseCredential'
    | 'AgeCredential'
}

function buildSubjectData(type: 'MedicalLicenseCredential' | 'AgeCredential'): Record<string, unknown> {
  if (type === 'MedicalLicenseCredential') {
    return {
      name: (document.getElementById('rc-name') as HTMLInputElement)?.value?.trim() || 'Dr. Alice Smith',
      license: {
        licenseNumber: (document.getElementById('rc-licenseNumber') as HTMLInputElement)?.value?.trim() || 'GR-2024-12345',
        status: (document.getElementById('rc-status') as HTMLSelectElement)?.value || 'active',
        issueDate: (document.getElementById('rc-issueDate') as HTMLInputElement)?.value || '2024-01-15',
        expiryDate: (document.getElementById('rc-expiryDate') as HTMLInputElement)?.value || '2025-01-15',
        specialization: (document.getElementById('rc-specialization') as HTMLInputElement)?.value?.trim() || 'General Practice',
      },
    }
  }
  const ageVal = (document.getElementById('rc-age') as HTMLInputElement)?.value
  const age = ageVal ? parseInt(ageVal, 10) : 30
  const dateOfBirth = (document.getElementById('rc-dateOfBirth') as HTMLInputElement)?.value || undefined
  return { age, ...(dateOfBirth ? { dateOfBirth } : {}) }
}

function renderReceiveReview(): void {
  if (!receiveReviewEl) return
  const type = getSelectedCredentialType()
  const subjectData = buildSubjectData(type)
  const rows: string[] = [
    `<div><dt>Type</dt><dd>${type === 'MedicalLicenseCredential' ? 'Medical license' : 'Age credential'}</dd></div>`,
    `<div><dt>Issuer</dt><dd>${ISSUER_ALIAS}</dd></div>`,
  ]
  if (type === 'MedicalLicenseCredential' && typeof subjectData.name === 'string') {
    rows.push(`<div><dt>Name</dt><dd>${subjectData.name}</dd></div>`)
    const lic = subjectData.license as Record<string, unknown>
    if (lic) {
      rows.push(`<div><dt>License number</dt><dd>${String(lic.licenseNumber ?? '')}</dd></div>`)
      rows.push(`<div><dt>Status</dt><dd>${String(lic.status ?? '')}</dd></div>`)
    }
  } else if (type === 'AgeCredential') {
    rows.push(`<div><dt>Age</dt><dd>${String((subjectData as { age?: number }).age ?? '')}</dd></div>`)
    if ((subjectData as { dateOfBirth?: string }).dateOfBirth) {
      rows.push(`<div><dt>Date of birth</dt><dd>${(subjectData as { dateOfBirth: string }).dateOfBirth}</dd></div>`)
    }
  }
  receiveReviewEl.innerHTML = rows.join('')
}

async function submitReceiveCredential(): Promise<void> {
  const type = getSelectedCredentialType()
  const subjectData = buildSubjectData(type)
  const signer = new WebCryptoSignerBrowser()
  const keyId = 'holder-key-1'
  const { issuerParticipant } = await ensureParticipantsAndDids(signer, keyId)
  await postJson<{ verifiableCredential: string }>(`${holderUrl}/request-vc`, {
    type,
    subjectData,
    issuerAlias: issuerParticipant.title,
  })
  const list = await getJson<ListVcsResponse>(`${holderUrl}/list-vcs`)
  renderCredentials(list)
  closeReceiveModal()
  switchTab('credentials')
}

modalEl?.querySelector('.wallet-modal-backdrop')?.addEventListener('click', closeReceiveModal)
modalCloseBtn?.addEventListener('click', closeReceiveModal)
modalCancelBtn?.addEventListener('click', closeReceiveModal)
modalBackBtn?.addEventListener('click', () => {
  showReceiveStep(receiveStep - 1)
})
modalNextBtn?.addEventListener('click', () => {
  selectedType = getSelectedCredentialType()
  if (receiveStep === 1) {
    showReceiveStep(2)
  } else if (receiveStep === 2) {
    showReceiveStep(3)
  }
})
modalAcceptBtn?.addEventListener('click', async () => {
  try {
    await submitReceiveCredential()
  } catch (e) {
    log(`Receive credential failed: ${e instanceof Error ? e.message : String(e)}`)
  }
})
document.querySelectorAll('input[name="credential-type"]').forEach((input) => {
  input.addEventListener('change', () => {
    selectedType = getSelectedCredentialType()
    if (receiveStep === 2) {
      document.getElementById('receive-form-medical')!.hidden = selectedType !== 'MedicalLicenseCredential'
      document.getElementById('receive-form-age')!.hidden = selectedType !== 'AgeCredential'
    }
  })
})

receiveCredentialButton?.addEventListener('click', () => {
  openReceiveModal()
})

document.getElementById('credential-detail-close')?.addEventListener('click', closeCredentialDetail)
document.getElementById('credential-detail-close-btn')?.addEventListener('click', closeCredentialDetail)
document.querySelector('#credential-detail-modal .wallet-modal-backdrop')?.addEventListener('click', closeCredentialDetail)

presentCredentialHeaderButton?.addEventListener('click', async () => {
  switchTab('present')
  try {
    await presentMedicalLicense()
  } catch (e) {
    log(`Presentation failed: ${e instanceof Error ? e.message : String(e)}`)
  }
})

// Initialize identity and credential list on load
loadInitialState().catch((e) => {
  log(`Initialization error: ${e instanceof Error ? e.message : String(e)}`)
})
