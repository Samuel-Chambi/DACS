# DACS MVP Roadmap — Phase-Based Execution Plan

**Goal:** A registrar issues a tamper-proof credential in under 30 seconds. A student claims it in a digital wallet. An employer verifies it in under 10 seconds via QR code. A forged credential fails. No registrar is ever called again.

**Duration:** 8 weeks (March–May 2026)
**Team:** 3 full-stack engineers
**Budget:** 30,000 GB total (10,000 GB/person)

**Critical Path:** Smart Contracts → VC Signing → Issuance API → Claim Flow → Verification Portal → Revocation → Integration

---

## Technical Foundation

**Stack:**
- Frontend: Next.js 15 (App Router) + TypeScript + shadcn/ui + TanStack Query + React Hook Form
- Backend: Node.js 22 LTS + Fastify 5 + TypeScript + Prisma 7 + PostgreSQL 16
- Blockchain: Polygon PoS (Amoy testnet → Mainnet), Solidity 0.8.x, Hardhat, ethers.js v6
- VC/DID: Veramo 7.x + @digitalbazaar/vc (W3C VC 2.0), Ed25519 signatures, SHA-256 hashing
- Queue: BullMQ + Redis 7
- Auth: JWT (jsonwebtoken) + bcrypt (operators), Ed25519 (agent/issuer identity)

**Infrastructure Status:**
- ✅ Database schema created
- ✅ Backend package structure
- ✅ Frontend infrastructure (components, routing, stores)
- ✅ Monorepo structure (Turborepo + pnpm workspaces)

**Standards:**
- All code follows `/agent-os/standards/` patterns
- Package naming: `@dacs/<package-name>`

---

## Phase 1: MVP — Core Services

### 1A. Smart Contracts & On-Chain Anchoring

> **Impact: Critical** — No trustless verification without immutable on-chain records.

- [ ] `P0` `contracts` — **CredentialRegistry.sol** — `anchorCredential(bytes32 hash)` stores hash + issuer + timestamp. `getCredential(bytes32 hash)` returns anchor metadata. OpenZeppelin AccessControl (ISSUER_ROLE). Events: `CredentialAnchored`. Tests: 100% coverage.
- [ ] `P0` `contracts` — **RevocationRegistry.sol** — `revokeCredential(bytes32 hash, string reason)` stores revocation. `isRevoked(bytes32 hash)` returns status. Events: `CredentialRevoked`. Tests: 100% coverage.
- [ ] `P0` `contracts` — **Deploy to Polygon Amoy** — Hardhat deployment script. Save contract addresses to `.env`. Verify on PolygonScan.
- [ ] `P1` `contracts` — **Contract integration tests** — Hardhat test: anchor → verify → revoke → re-verify full cycle.
- [ ] `P2` `contracts` — **Polygon Mainnet deployment** — Deploy to mainnet after Amoy testing. Gas cost audit.

### 1B. VC/DID Layer (Credential Signing)

> **Impact: Critical** — No credentials without signing. Blocks issuance and verification.

- [ ] `P0` `packages/vc-utils` — **Veramo agent setup** — Configure KeyManagementSystem, DIDManager, CredentialPlugin. Support `did:web` (institutions) and `did:key` (students). Ed25519 signing.
- [ ] `P0` `packages/vc-utils` — **buildCredentialPayload()** — Returns unsigned W3C VC JSON. Accepts recipient, metadata, issuerDID.
- [ ] `P0` `packages/vc-utils` — **signCredential()** — Signs with Ed25519. Returns W3C VC with `Ed25519Signature2020` proof.
- [ ] `P0` `packages/vc-utils` — **hashCredential()** — SHA-256 hash of signed VC for on-chain anchoring.
- [ ] `P0` `packages/vc-utils` — **verifyCredential()** — Verifies signature against issuer's public key. Confirms cryptographic validity.
- [ ] `P1` `packages/vc-utils` — **did:web resolution** — Serve `/.well-known/did.json` from API. Confirm DIF Universal Resolver can resolve.
- [ ] `P2` `packages/vc-utils` — **@digitalbazaar/vc DataIntegrityProof** — Layer in W3C VC 2.0 strict compliance for interoperability.

### 1C. Credential Issuance API

> **Impact: Critical** — No credentials issued without this. Blocks claim flow and verification.

- [ ] `P0` `backend` — **POST /credentials/issue** — Validate input (Zod). Build VC payload. Sign (Ed25519). Compute hash. Anchor on Polygon. Store in PostgreSQL. Trigger claim email. Log audit. Return `{ credential_id, status: "issued", anchor_tx, claim_url }`.
- [ ] `P0` `backend` — **POST /credentials/issue/batch** — Accept CSV/JSON array. Validate all records upfront (422 with field-level errors). Enqueue BullMQ jobs (chunk size: 50). Return `{ batch_id, total, status: "processing" }`.
- [ ] `P0` `backend` — **BullMQ batch worker** — Process each item: sign → anchor → store → email. Track progress (total, succeeded, failed).
- [ ] `P1` `backend` — **GET /batches/:batch_id** — Return batch progress. Include per-item errors for failed rows.
- [ ] `P1` `backend` — **Audit logging** — Every issuance logged: `institution_id`, `credential_id`, `actor_id`, `timestamp`, `action: "issued"`.

### 1D. Operator Auth & Dashboard

> **Impact: High** — No admin functions without operator login.

- [ ] `P0` `backend` — **JWT auth** — `jsonwebtoken` + bcrypt. Login endpoint returns JWT. Middleware validates on `/admin/*` routes.
- [ ] `P1` `backend` — **Operator entity** — `email`, `role` (REGISTRAR|ADMIN|VIEWER), `created_at`, `last_login_at`.
- [ ] `P1` `frontend` — **Login page** — Email + password form. Calls login endpoint. Stores JWT. Redirects to dashboard.
- [ ] `P1` `frontend` — **Protected routes** — Wrapper checks auth state. Redirects to login if unauthenticated.
- [ ] `P1` `frontend` — **Dashboard shell** — Sidebar navigation (Issue, Credentials, Verifications, Reports, Settings). Header with user email, logout.

### 1E. Student Wallet & Claim Flow

> **Impact: High** — No student experience without wallet. Blocks demo value.

- [ ] `P0` `backend` — **GET /claim/:token** — Public endpoint. Fetch credential info by claim token. Return preview (institution, title, recipient).
- [ ] `P0` `backend` — **POST /claim/:token/redeem** — Create wallet account (email + password). Assign `did:key`. Link credential to wallet.
- [ ] `P0` `frontend` — **Claim page** — Display credential preview. Account creation form. On success: credential appears in wallet, redirect to detail.
- [ ] `P1` `frontend` — **Wallet credential list** — Card grid of credentials. Status badges (active/revoked/expired). Search/filter.
- [ ] `P1` `frontend` — **Credential detail page** — Institution info, credential metadata, status, on-chain tx link (PolygonScan).

### 1F. Verification Portal

> **Impact: Critical** — Core value proposition. Trustless, instant verification.

- [ ] `P0` `backend` — **GET /verify/:id** (public, no auth) — Fetch VC from DB. Recompute SHA-256. Check on-chain anchor. Check revocation status. Verify Ed25519 signature. Return full verification result.
- [ ] `P0` `backend` — **POST /verify/:id** (tamper detection) — Accept optional `vc_json` body. Compare hash to on-chain anchor. Detect externally modified credentials.
- [ ] `P1` `backend` — **GET /credentials/:id/qr** — Generate QR code PNG encoding verification URL.
- [ ] `P1` `backend` — **GET /credentials/:id/share** — Generate shareable verification URL.
- [ ] `P1` `frontend` — **Verification portal** — QR scanner (html5-qrcode) + manual URL input. 3 states: Valid (green), Invalid/Tampered (red), Revoked (red). Mobile-optimized.

### 1G. Revocation

> **Impact: High** — Required for credential lifecycle. Missing = incomplete system.

- [ ] `P0` `backend` — **POST /credentials/:id/revoke** — Validate actor has REVOKER_ROLE. Call RevocationRegistry on Polygon. Update status in DB. Log audit.
- [ ] `P1` `frontend` — **Revocation UI** — "Revoke" button with confirmation dialog (reason required). Status badge update.
- [ ] `P1` `frontend` — **Revocation display in wallet** — Credential stays visible with revocation banner (reason + date).

### 1H. PWA & Offline Support

> **Impact: Medium** — Enhances student experience. Not blocking for demo.

- [ ] `P1` `frontend` — **PWA configuration** — next-pwa service worker. Manifest for home screen. Offline credential viewing.
- [ ] `P1` `frontend` — **W3C VC JSON export** — Download button for signed credential as `.json` file.
- [ ] `P2` `frontend` — **Offline verification cache** — Store recently verified credentials for offline review.

---

## Phase 2: Integration & Hardening

### 2A. End-to-End Testing

> **Impact: High** — Ensures all components work together.

- [ ] `P0` `backend` — **Integration tests** — Full pipeline: issue → anchor → claim → verify → revoke → re-verify.
- [ ] `P0` `backend` — **LMSR property-based tests** — N/A (no LMSR, but verify credential hash integrity round-trip.
- [ ] `P1` `frontend` — **Cross-browser testing** — Chrome, Firefox, Safari, Edge. Mobile Safari + Chrome.
- [ ] `P2` `frontend` — **WCAG 2.1 AA audit** — Keyboard navigation, screen reader labels, color contrast.

### 2B. Performance & Security

> **Impact: Medium** — Required for production confidence.

- [ ] `P1` `backend` — **Load testing** — 1000 credential batch in < 5 minutes. 50 concurrent verifications < 10 seconds.
- [ ] `P1` `backend` — **Security review** — JWT expiry, rate limiting (Fastify rate-limit), SQL injection (Prisma parameterized), input validation.
- [ ] `P2` `backend` — **Key management hardening** — AES-256-GCM encrypted key files (MVP). AWS KMS scaffold (Phase 2).

### 2C. Documentation

> **Impact: Medium** — Required for onboarding and maintenance.

- [ ] `P0` — **DEPLOYMENT.md** — Step-by-step from zero to running production.
- [ ] `P1` — **VC_LIFECYCLE.md** — How credentials are built, signed, anchored, verified, revoked.
- [ ] `P1` — **ARCHITECTURE.md** — Architecture diagram + decision rationale.

---

## Green Light Acceptance Criteria

*These must ALL pass for demo to proceed.*

### Credential Issuance (5 criteria)
1. ✅ Registrar issues single credential via dashboard form → email received → claim link works → credential appears in wallet
2. ✅ Batch of 10 credentials issued via CSV → all processed → progress shows 100% → all claim emails sent
3. ✅ On-chain anchor tx hash visible on Amoy PolygonScan for each issued credential
4. ✅ Credentials list shows all issued credentials with correct status
5. ✅ Audit log records every issuance event

### Verification (3 criteria)
6. ✅ Employer scans QR code → verification result loads in < 10 seconds
7. ✅ Modify credential JSON → verification returns Invalid (tampered)
8. ✅ Verification portal works on mobile (iPhone Safari, Android Chrome)

### Revocation (2 criteria)
9. ✅ Registrar revokes credential → wallet shows revocation notice → next verification returns Revoked
10. ✅ Student exports credential as W3C VC JSON file

### Operator Console (2 criteria)
11. ✅ Operator can log in → dashboard renders with navigation
12. ✅ Operator can navigate to credentials, verifications pages and view data

---

## Demo Script (15-20 minutes)

**Setup (Pre-Demo):**
- PostgreSQL running with schema
- Backend running: `npm run dev` in `apps/api`
- Frontend running: `npm run dev` in `apps/registrar`
- Contracts deployed to Polygon Amoy

**Demo Flow:**

**1. Operator Login (2 min)**
- Navigate to registrar dashboard login
- Enter credentials → redirected to dashboard
- Show sidebar: Issue, Credentials, Verifications, Reports

**2. Issue Single Credential (3 min)**
- Navigate to Issue page
- Fill form: recipient name, email, credential type, title, program, issue date
- Submit → success toast with claim URL
- Show credential in list with "Active" status
- Show on-chain tx hash on PolygonScan

**3. Batch Issuance (3 min)**
- Navigate to Batch Issue page
- Upload CSV with 5 records
- Preview table → submit
- Progress indicator → 100% complete
- Show 5 claim emails sent

**4. Student Claim Flow (3 min)**
- Open claim email → click link
- Create wallet account (email + password)
- Credential appears in wallet
- Show credential detail: institution, title, metadata, on-chain tx link

**5. QR Sharing & Verification (3 min)**
- In wallet: click "Share" → QR code appears
- Open verification portal in new browser/device
- Scan QR → verification result: Valid (green)
- Show institution name, credential type, recipient, date, on-chain reference

**6. Revocation & Re-verification (2 min)**
- In registrar dashboard: click "Revoke" on credential
- Enter reason → confirm
- In wallet: revocation banner appears
- In verification portal: scan same QR → shows Revoked (red) with reason

**7. Tamper Detection (2 min)**
- Export credential as W3C VC JSON
- Modify `credentialSubject.name` field
- In verification portal: upload modified JSON
- Result: Invalid (red) — "Credential data does not match blockchain record"

**Demo Success Metrics:**
- All 12 acceptance criteria demonstrated
- Verification completes in < 10 seconds
- Zero manual steps between issuance and verification
- Audit trail complete and queryable

---

## Risk Mitigation

| Risk | Mitigation | Owner |
|------|-----------|-------|
| **Polygon RPC rate limits** | Alchemy free tier: 300 req/sec. Batch anchor calls with 200ms delay. Use event polling not constant RPC calls. | Dev A |
| **Ed25519 signing bottleneck at scale** | Local signing: ~50μs/credential. AWS KMS scaffold for production (300 sign/sec). BullMQ concurrency cap. | Dev A |
| **Veramo/DCC version conflicts** | Pin DCC to specific commit hash. Run DCC integration tests in Week 1 before building on top. | Dev C |
| **@digitalbazaar/vc JSON-LD complexity** | Use Veramo JWT VCs for MVP. Layer in @digitalbazaar DataIntegrityProof in Phase 2 if time permits. | Dev C |
| **Student claim email in spam** | Configure Resend with custom domain SPF/DKIM. Use pre-heated domain. Test with Gmail + Outlook. | Dev B |
| **Timeline slips** | P0 features are hard scope. P1 features dropped before P0 is cut. DCC saves 4-5 weeks — protect that head start. | All |
| **Smart contract vulnerability** | Use only OpenZeppelin audited code. No custom math. Testnet deploy → audit → Mainnet. | Dev A |

---

## Testing Coverage Targets

| Component | Target | Test Type |
|-----------|--------|-----------|
| **CredentialRegistry.sol** | 100% | Hardhat + Chai unit tests |
| **RevocationRegistry.sol** | 100% | Hardhat + Chai unit tests |
| **VeramoAgentService** | 90%+ | Unit tests + integration tests |
| **IssuanceService** | 80%+ | Unit tests + integration tests |
| **VerificationService** | 80%+ | Unit tests + integration tests |
| **TradingService** | 80%+ | Unit tests + integration tests |
| **Controllers** | 70%+ | Integration tests (Supertest) |
| **Frontend components** | 0% (optional) | E2E tests (Playwright) |

---

## Success Metrics (Post-Demo)

| Metric | Target | Actual |
|--------|--------|--------|
| **Green Light Criteria Met** | 12/12 | ___ |
| **Code Coverage** | Services 80%+, Controllers 70%+ | ___ |
| **Integration Tests Passing** | 100% | ___ |
| **API Endpoints Documented** | 100% | ___ |
| **Demo Duration** | 15-20 minutes | ___ |
| **Critical Bugs Found in Demo** | 0 | ___ |
| **Minor Bugs Found in Demo** | <3 | ___ |
| **Verification Time** | <10 seconds | ___ |
| **Batch Issuance (10 creds)** | <2 minutes | ___ |

---

## Post-MVP Roadmap (Next 3 Months)

### Month 1: Production Ready
- Horizontal scaling (multiple Node.js instances, Redis cache)
- Production deployment (Railway/Render backend, Vercel frontend, Neon database)
- Key management: AES-256-GCM (MVP) → AWS KMS (Phase 2)
- Monitoring and alerting (Sentry errors, uptime checks)

### Month 2: Advanced Features
- Credential expiration enforcement
- Multi-admin RBAC (Issuer / Revoker / Admin / Viewer)
- Key rotation for institutions
- Credential transfer between wallets
- CSV issuance report export

### Month 3: Scale & Expansion
- OID4VCI credential exchange protocol
- IPFS migration for off-chain storage
- Non-custodial wallet export (Sphereon/Altme)
- LinkedIn credential sharing
- LMS integrations (Canvas, Moodle)

---

## Out of Scope (Post-MVP)

- Transcript generation
- OID4VCI credential exchange protocol
- IPFS migration for off-chain storage
- AWS KMS production key management
- BitstringStatusList revocation (W3C Recommendation)
- Non-custodial wallet export (Sphereon/Altme)
- LinkedIn credential sharing
- LMS integrations (Canvas, Moodle)
- Multi-admin RBAC
- Key rotation
- Zero-Knowledge Proof selective disclosure
- Mobile native apps (iOS + Android)
- Cross-border EBSI alignment

---

**See also:**
- [mission.md](./mission.md) — Product vision and goals
- [tech-stack.md](./tech-stack.md) — Technology choices
- [dacs_roadmap.md](../../dacs_roadmap.md) — Detailed technical roadmap
- [../standards/](../standards/) — Coding standards for implementation
