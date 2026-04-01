# DACS — Technical Roadmap
### Decentralized Academic Credentialing System · MVP Sprint · March–May 2026

> **Team:** 3 Full-Stack Developers · **Timeline:** 8 Weeks · **Target:** Green Light Demo  
> **Budget:** 30,000 GB (10,000 GB/person) · **Status:** In Progress

---

## Table of Contents

1. [Project North Star](#1-project-north-star)
2. [Architecture Overview](#2-architecture-overview)
3. [Final Tech Stack Decisions](#3-final-tech-stack-decisions)
4. [Team & Role Assignments](#4-team--role-assignments)
5. [Sprint Plan (8 Weeks)](#5-sprint-plan-8-weeks)
6. [Feature Breakdown by Priority](#6-feature-breakdown-by-priority)
7. [Smart Contract Architecture](#7-smart-contract-architecture)
8. [Data Models](#8-data-models)
9. [API Contract Summary](#9-api-contract-summary)
10. [Environment & Infrastructure Setup](#10-environment--infrastructure-setup)
11. [Definition of Done — Green Light Demo](#11-definition-of-done--green-light-demo)
12. [Risk Register](#12-risk-register)
13. [Post-MVP Roadmap (Phases 2–4)](#13-post-mvp-roadmap-phases-24)

---

## 1. Project North Star

### The Green Light in One Sentence
A registrar issues a tamper-proof credential in under 30 seconds. A student claims it in a digital wallet. An employer verifies it in under 10 seconds via QR code. A forged credential fails. No registrar is ever called again.

### What We Are Proving
| Claim | How the Demo Proves It |
|---|---|
| Credentials are tamper-proof | Modify a credential JSON → verification returns ❌ Invalid |
| Verification is trustless | Employer verifies via QR with zero account, zero API key, zero phone call |
| Students own their records | Credential persists in wallet even if issuing institution goes offline |
| Revocation is instant | Registrar revokes → employer sees ❌ Revoked on next scan |

### What This Is NOT
- A document manager or PDF generator
- A grade management system
- A blockchain-for-blockchain's-sake project
- A native mobile app (web-only for MVP)

---

## 2. Architecture Overview

### System Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        DACS PLATFORM                            │
│                                                                 │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │  REGISTRAR   │    │   STUDENT    │    │   VERIFICATION   │  │
│  │  DASHBOARD   │    │   WALLET     │    │     PORTAL       │  │
│  │  (Next.js)   │    │  (Next.js    │    │   (Next.js SSR)  │  │
│  │              │    │   PWA)       │    │   Public. No     │  │
│  │  Auth: SSO   │    │  Auth: Email │    │   auth required  │  │
│  └──────┬───────┘    └──────┬───────┘    └────────┬─────────┘  │
│         │                  │                      │            │
│  ───────────────────────────────────────────────────────────── │
│                    REST API · JWT Auth                          │
│  ───────────────────────────────────────────────────────────── │
│         │                  │                      │            │
│  ┌──────▼──────────────────▼──────────────────────▼─────────┐  │
│  │                  BACKEND (Node.js + TypeScript)           │  │
│  │                                                           │  │
│  │  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐  │  │
│  │  │ Credential │  │   Wallet /   │  │   Verification   │  │  │
│  │  │  Issuance  │  │   Claim      │  │   Service        │  │  │
│  │  │  Service   │  │   Service    │  │   (on-chain      │  │  │
│  │  │            │  │              │  │    lookup)       │  │  │
│  │  └─────┬──────┘  └──────┬───────┘  └────────┬─────────┘  │  │
│  │        │                │                   │            │  │
│  │  ┌─────▼──────┐  ┌──────▼──────┐  ┌────────▼────────┐   │  │
│  │  │  Signing   │  │  PostgreSQL │  │  BullMQ + Redis │   │  │
│  │  │  Service   │  │  (Prisma)   │  │  (Batch Jobs)   │   │  │
│  │  │ (Ed25519)  │  │             │  │                 │   │  │
│  │  └─────┬──────┘  └─────────────┘  └─────────────────┘   │  │
│  │        │                                                  │  │
│  │  ┌─────▼──────────────────────────────────────────────┐  │  │
│  │  │  Veramo Agent (DID + VC lifecycle management)      │  │  │
│  │  │  @digitalbazaar/vc (DataIntegrityProof / W3C 2.0)  │  │  │
│  │  └─────┬──────────────────────────────────────────────┘  │  │
│  └────────┼──────────────────────────────────────────────────┘  │
│           │                                                     │
│  ─────────────────────────────────────────────────────────────  │
│                    BLOCKCHAIN LAYER                             │
│  ─────────────────────────────────────────────────────────────  │
│           │                                                     │
│  ┌────────▼──────────────────────────────────────────────────┐  │
│  │              Polygon PoS (Amoy Testnet → Mainnet)         │  │
│  │                                                           │  │
│  │   CredentialRegistry.sol        RevocationRegistry.sol   │  │
│  │   - anchorCredential(hash)       - revokeCredential(hash) │  │
│  │   - getCredential(hash)          - isRevoked(hash)        │  │
│  │   AccessControl (OpenZeppelin)                            │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### Key Architectural Decisions & Rationale

**Polygon PoS over Hyperledger Besu**
Polygon was chosen because DACS's core value proposition is *trustless public verification* — any employer in the world must be able to verify a credential without calling anyone, without an account, and without access to a private network. A permissioned Besu chain would require building a public API gateway on top, recreating centralized trust. Polygon delivers ~5-second finality, ~$0.0002 per credential anchor, zero DevOps infrastructure, and PolygonScan public auditability. Avoiding Polygon zkEVM — it is scheduled for shutdown by end of 2026.

**Custodial Web Wallet over Non-Custodial**
Students expect web app UX with password recovery, not seed phrase management. A custodial PWA gets to market in 8 weeks and students actually use it. Credentials are stored as AES-256-GCM encrypted blobs in PostgreSQL. Non-custodial export (move credentials to Sphereon/Altme mobile wallets) is a Phase 2 feature.

**Encrypted PostgreSQL over IPFS**
IPFS integration costs 2+ weeks for a feature already achievable with database storage + on-chain hash anchoring. The tamper-evidence guarantee is identical: SHA-256 hash the credential at issuance, anchor on Polygon, verify hash matches on every lookup. Designed for IPFS migration in Phase 2 without architecture changes.

**Veramo + @digitalbazaar/vc dual-library approach**
Veramo provides a mature TypeScript plugin architecture for DID and VC lifecycle management with built-in support for `did:web`, `did:key`, and `did:ethr`. `@digitalbazaar/vc` fills the gap for strict W3C VC 2.0 DataIntegrityProof (`eddsa-rdfc-2022`) when interoperability requires it. SpruceID/DIDKit was archived July 2025 and must not be used.

**DCC (MIT Digital Credentials Consortium) as Foundation**
The DCC's open-source microservices (`issuer-coordinator`, `dcc-admin-dashboard`, `signing-service`, `status-service-db`) handle the core VC issuance, signing, and revocation pipeline. They are purpose-built for academic credentials, MIT-licensed, and deployable via Docker Compose. Estimated time savings: 4–5 weeks. The team's primary effort goes to customization, Polygon integration, and the student wallet — not rebuilding infrastructure from scratch.

---

## 3. Final Tech Stack Decisions

### Monorepo Structure

```
dacs/
├── apps/
│   ├── registrar/         # Admin dashboard — Next.js 15 App Router
│   ├── wallet/            # Student PWA — Next.js 15 App Router
│   ├── verify/            # Public verification portal — Next.js 15 SSR
│   └── api/               # Backend REST API — Node.js + Fastify
├── packages/
│   ├── ui/                # Shared shadcn/ui components (Radix + Tailwind)
│   ├── api-client/        # Typed API client (fetch + Zod schemas)
│   ├── types/             # Shared TypeScript types + Zod validators
│   ├── vc-utils/          # VC signing, verification, formatting utilities
│   └── contracts/         # Hardhat project — Solidity + scripts + tests
├── infra/
│   ├── docker-compose.yml # Local dev stack
│   └── docker-compose.prod.yml
├── turbo.json
└── pnpm-workspace.yaml
```

### Layer-by-Layer Stack

#### Blockchain Layer
| Decision | Choice | Why |
|---|---|---|
| Chain | **Polygon PoS** | Public verifiability, ~$0.0002/tx, ~5s finality, zero infra |
| Testnet | **Amoy** | Official Polygon testnet (Mumbai deprecated) |
| Smart Contract Language | **Solidity 0.8.x** | Stable, audited OpenZeppelin support |
| Contract Framework | **Hardhat** | TypeScript-native, best plugin ecosystem |
| Contract Libraries | **OpenZeppelin Contracts v5** | AccessControl, battle-tested security patterns |
| Web3 Client | **ethers.js v6** | TypeScript-native, active maintenance |
| Contract Testing | **Hardhat + Chai + hardhat-gas-reporter** | Standard pipeline |

#### VC / DID Layer
| Decision | Choice | Why |
|---|---|---|
| Primary VC Framework | **Veramo 7.x** | TypeScript-native, plugin architecture, DID + VC lifecycle |
| W3C VC 2.0 Compliance | **@digitalbazaar/vc + eddsa-rdfc-2022** | Reference implementation, DataIntegrityProof |
| Credential Format (MVP) | **JWT-based VC (Veramo default)** | Fastest path, 1-2 days to first issuance |
| Credential Format (P2) | **JSON-LD DataIntegrityProof** | W3C 2.0 strict compliance via @digitalbazaar |
| DID Method — Institutions | **did:web** | Human-readable, DNS+HTTPS trust, key rotation via JSON |
| DID Method — Students | **did:key** | Zero infrastructure, deterministic, instant creation |
| Open Source Foundation | **MIT DCC (issuer-coordinator, signing-service, status-service-db)** | 4-5 weeks saved, MIT license |
| Signature Algorithm | **Ed25519 (EdDSA)** | PRD requirement, fastest, smallest signatures |
| Hash Algorithm | **SHA-256** | PRD requirement, credential fingerprinting |

#### Backend Layer
| Decision | Choice | Why |
|---|---|---|
| Runtime | **Node.js 22 LTS + TypeScript 5.x** | Shared language across stack |
| Web Framework | **Fastify 5** | 3× faster than Express, native TypeScript, schema validation |
| ORM | **Prisma 7** | Schema-first, type-safe queries, auto-migration |
| Database | **PostgreSQL 16** | ACID, JSON columns for VC blobs, battle-tested |
| Queue / Worker | **BullMQ + Redis 7** | Batch issuance, retries, progress tracking |
| Auth | **JWT (jsonwebtoken) + bcrypt** | Stateless, simple to implement |
| Email | **Resend** | Developer-first API, React Email templates |
| Validation | **Zod 3** | TypeScript-first schema validation, shared with frontend |
| Logging | **Pino** | Structured JSON logs, Fastify-native |
| Key Management (MVP) | **Node.js crypto + AES-256-GCM encrypted files** | Ships in 1 day |
| Key Management (Prod) | **AWS KMS (Ed25519 support added Nov 2025)** | HSM-backed, $1/key/month |
| QR Generation | **qrcode npm package** | Simple, no dependencies |

#### Frontend Layer
| Decision | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router + Turbopack)** | SSR, SSG, PWA support, largest ecosystem |
| UI Components | **shadcn/ui (Radix UI + Tailwind CSS)** | Accessible, copy-paste ownership, dashboard templates |
| Data Fetching | **TanStack Query v5** | Server state management, caching, optimistic updates |
| Forms | **React Hook Form + Zod** | Performant, type-safe, minimal re-renders |
| Tables | **TanStack Table v8** | Sorting, filtering, pagination for credentials list |
| QR Scanner | **html5-qrcode** | Camera access, no native app required |
| Icons | **Lucide React** | Consistent, tree-shakeable |
| Toasts | **Sonner** | Best-in-class shadcn/ui compatible |
| PWA | **next-pwa** | Service Worker, offline credential viewing |

#### Infrastructure & DevOps
| Decision | Choice | Why |
|---|---|---|
| Containerization | **Docker + Docker Compose** | Reproducible local and prod environments |
| Monorepo Tooling | **Turborepo + pnpm workspaces** | Fast builds, shared packages, task orchestration |
| CI/CD | **GitHub Actions** | Smart contract tests, lint, type-check, Docker build |
| API Deployment | **Railway or Render** | Fast setup, managed PostgreSQL + Redis add-ons |
| Frontend Deployment | **Vercel** | Next.js-native, Edge Network, preview deployments |
| Polygon RPC | **Alchemy (Amoy + Mainnet)** | Free tier sufficient for MVP, reliable archive nodes |
| Contract Deployment | **Hardhat + dotenv** | Scripted, repeatable, version-controlled |

---

## 4. Team & Role Assignments

### Dev A — Backend-Heavy Full Stack (Blockchain + API Core)
**Primary ownership:** Smart contracts · Polygon integration · Backend API · Signing service · BullMQ batch pipeline

Week 1–2: Smart contracts (CredentialRegistry + RevocationRegistry), Hardhat setup, Polygon Amoy deployment, ethers.js integration, Fastify API skeleton, DCC service deployment
Week 3–4: Credential issuance endpoint, signing service (Ed25519), batch issuance pipeline (BullMQ), audit log table, JWT auth
Week 5–6: Revocation endpoint, on-chain revocation flag update, key rotation scaffolding, API hardening
Week 7–8: Polygon Mainnet deployment, batch performance testing (1000+ credentials), integration testing, gas cost audit

### Dev B — Frontend-Heavy Full Stack (Registrar Dashboard + Verification Portal)
**Primary ownership:** Registrar dashboard · Public verification portal · UI component library · Email templates

Week 1–2: Turborepo monorepo setup, shared `ui` package (shadcn/ui), Registrar dashboard shell (auth, layout, navigation)
Week 3–4: Issue credential form (single), batch CSV upload with progress indicator, credentials list with TanStack Table (filter by status/type/date)
Week 5–6: Public verification portal (QR scanner + URL lookup, result display), revocation UI in dashboard, verification activity view
Week 7–8: WCAG 2.1 AA audit, responsive design polish, error states, end-to-end flow testing, demo preparation

### Dev C — Systems Full Stack (Student Wallet + VC/DID Layer + Lifecycle)
**Primary ownership:** Student wallet PWA · VC/DID tooling (Veramo + DCC) · Credential lifecycle · Email claim flow

Week 1–2: Veramo agent configuration (did:web + did:key providers), DCC signing-service + status-service-db integration, W3C VC generation (first signed credential end-to-end)
Week 3–4: Student wallet — claim flow (email link → account creation → credential appears), credential detail view, wallet shell (list, metadata display)
Week 5–6: QR code sharing + shareable URL generation, credential export (W3C VC JSON), revoked credential display (with notice), wallet PWA (next-pwa, offline support)
Week 7–8: End-to-end flow testing (issue → claim → verify → revoke → re-verify), tamper detection demo, cross-browser testing, demo script rehearsal

---

## 5. Sprint Plan (8 Weeks)

> **Sprint Rhythm:** 2-week sprints · Daily async standups (written) · End-of-sprint demo to team lead
> **Definition of Done (per task):** Code reviewed, tests passing, deployed to staging, feature documented

---

### Sprint 1 (Week 1–2) — Foundation & Infrastructure
**Goal:** Every developer has a working local environment. First W3C VC signed. Contracts deployed to Amoy. Monorepo building.

#### Dev A Tasks
- [ ] Initialize Hardhat project in `packages/contracts`
- [ ] Write `CredentialRegistry.sol` — `anchorCredential(bytes32 hash, address issuer)`, `getCredential(bytes32 hash)`, events
- [ ] Write `RevocationRegistry.sol` — `revokeCredential(bytes32 hash, string reason)`, `isRevoked(bytes32 hash)`
- [ ] Implement OpenZeppelin `AccessControl` (ISSUER_ROLE, REVOKER_ROLE, ADMIN_ROLE)
- [ ] Write contract unit tests (Hardhat + Chai) — 100% coverage on core functions
- [ ] Deploy both contracts to Polygon Amoy testnet, save addresses to `.env`
- [ ] Initialize Fastify API project in `apps/api` with TypeScript, Zod, Pino
- [ ] Set up Docker Compose: api, postgres, redis services
- [ ] Configure Prisma schema — initial tables: `institutions`, `credentials`, `batch_jobs`, `audit_logs`, `signing_keys`
- [ ] Run first migration — confirm PostgreSQL schema

#### Dev B Tasks
- [ ] Initialize Turborepo monorepo — `pnpm-workspace.yaml`, `turbo.json`, shared build pipeline
- [ ] Create `packages/ui` — install shadcn/ui, configure Tailwind, export base components (Button, Card, Input, Table, Badge, Dialog, Toast)
- [ ] Initialize `apps/registrar` — Next.js 15, App Router, install shadcn/ui from shared package
- [ ] Build registrar auth pages (login, forgot password) — static UI, no backend yet
- [ ] Build registrar dashboard shell — sidebar navigation (Issue, Credentials, Reports, Settings), header, layout
- [ ] Create `packages/types` — define `Credential`, `Institution`, `BatchJob`, `AuditEntry` TypeScript types
- [ ] Set up GitHub Actions — lint, type-check, build pipeline for all apps

#### Dev C Tasks
- [ ] Initialize `apps/wallet` and `apps/verify` — Next.js 15, App Router
- [ ] Configure Veramo agent in `packages/vc-utils`:
  - Install: `@veramo/core`, `@veramo/did-manager`, `@veramo/did-provider-key`, `@veramo/did-provider-web`, `@veramo/credential-w3c`, `@veramo/data-store`
  - Configure KeyManagementSystem, DIDManager, CredentialPlugin
- [ ] Deploy DCC `issuer-coordinator` and `signing-service` via Docker Compose — verify running
- [ ] Deploy DCC `status-service-db` — verify revocation list endpoint functional
- [ ] Issue first W3C VC (end-to-end): create `did:key` for institution → create `did:key` for student → sign credential → log the signed VC JSON to console
- [ ] Verify the signed credential against the issuer's public key — confirm cryptographic validity
- [ ] Document: Veramo agent configuration, DID creation flow, VC signing flow in `packages/vc-utils/README.md`

#### Sprint 1 Acceptance Criteria
- `pnpm build` passes for all apps and packages from monorepo root
- Both smart contracts deployed on Polygon Amoy, addresses committed to repo config
- First W3C VC signed with Ed25519 and cryptographically verified (logged output sufficient)
- Registrar dashboard shell renders with navigation in browser
- Docker Compose starts all local services without errors

---

### Sprint 2 (Week 3–4) — Issuance Pipeline
**Goal:** A registrar can issue a credential (single and batch). Credential is signed, anchored on-chain, and student receives a claim email.

#### Dev A Tasks
- [ ] Implement `SigningService` interface with `LocalSigningService` (Node.js crypto, Ed25519, AES-256-GCM encrypted key file)
- [ ] `POST /credentials/issue` endpoint:
  - Validate input (Zod schema)
  - Build W3C VC payload (call `packages/vc-utils`)
  - Sign credential (Ed25519)
  - Compute SHA-256 hash of signed VC
  - Call `CredentialRegistry.anchorCredential(hash)` on Polygon Amoy
  - Store credential + anchor tx hash in PostgreSQL
  - Trigger claim email via Resend
  - Write audit log entry
  - Return `{ credential_id, status: "issued", anchor_tx, claim_url }`
- [ ] `POST /credentials/issue/batch` endpoint:
  - Accept CSV or JSON array of recipients
  - Validate all records upfront, return 422 with field-level errors on failure
  - Enqueue BullMQ job per batch item (chunk size: 50)
  - Return `{ batch_id, total, status: "processing" }`
- [ ] BullMQ worker — processes each credential in the queue: sign → anchor → store → email
- [ ] `GET /batches/:batch_id` — return progress (total, succeeded, failed, items with errors)
- [ ] Audit log: every issuance event logged with `institution_id`, `credential_id`, `actor_id`, `timestamp`, `action: "issued"`

#### Dev B Tasks
- [ ] Create `packages/api-client` — typed fetch wrapper using `packages/types` and Zod for response parsing
- [ ] Build "Issue Single Credential" form (registrar dashboard):
  - Fields: recipient name, email, credential type (certificate/badge), title, program, issue date, expiry (optional)
  - React Hook Form + Zod validation
  - Submit → `POST /credentials/issue` → success toast with `claim_url`
- [ ] Build "Batch Issue" page:
  - CSV upload with drag-and-drop (`react-dropzone`)
  - Preview table of parsed records before submission
  - Submit → progress indicator polling `GET /batches/:batch_id`
  - Final report: succeeded / failed rows, download error CSV
- [ ] Credentials list page:
  - TanStack Table: columns = recipient name, type, title, status badge, issue date, actions
  - Filter by status (active/revoked/expired), type, date range
  - Pagination, search by recipient name
- [ ] Email templates with React Email: "Claim Your Credential" email (institution name, credential title, CTA button linking to claim URL)

#### Dev C Tasks
- [ ] `packages/vc-utils` — `buildCredentialPayload(recipient, metadata, issuerDID)` → returns unsigned W3C VC JSON
- [ ] `packages/vc-utils` — `signCredential(unsignedVC, keyId)` → returns signed VC JSON with `Ed25519Signature2020` proof
- [ ] `packages/vc-utils` — `hashCredential(signedVC)` → returns SHA-256 hex string for on-chain anchoring
- [ ] Build wallet claim flow (`apps/wallet`):
  - `GET /claim/:token` — fetch credential info by claim token (pre-auth, public endpoint)
  - Create account page (email + password) — on submit, calls `POST /wallet/accounts`
  - After account creation → credential automatically added to wallet → redirect to credential detail
- [ ] Credential detail page in wallet:
  - Display: institution logo placeholder, credential title, recipient name, issue date, status badge
  - Metadata accordion: program, criteria narrative, issuer DID, on-chain tx hash (link to PolygonScan)
- [ ] Implement `did:web` for institutions:
  - Generate Ed25519 keypair for institution
  - Serve `/.well-known/did.json` from the API (or generate static file)
  - Confirm DIF Universal Resolver can resolve the institution's DID

#### Sprint 2 Acceptance Criteria
- Single credential issued via dashboard form → email received → claim link works → credential appears in wallet
- Batch of 10 credentials issued via CSV → all processed → progress shows 100% → all claim emails sent
- On-chain anchor tx hash visible on Amoy PolygonScan for each issued credential
- Credentials list shows all issued credentials with correct status

---

### Sprint 3 (Week 5–6) — Wallet, Verification & Revocation
**Goal:** Student can share credentials via QR/URL. Any employer can verify. Registrar can revoke. Tamper detection works.

#### Dev A Tasks
- [ ] `POST /credentials/:id/revoke` endpoint:
  - Validate actor has REVOKER_ROLE
  - Call `RevocationRegistry.revokeCredential(hash, reason)` on Polygon
  - Update credential status in PostgreSQL
  - Write audit log entry (who revoked, when, reason)
  - Return `{ credential_id, status: "revoked", revoked_at, tx_hash }`
- [ ] `GET /verify/:credential_id` (public, no auth):
  - Fetch signed VC from PostgreSQL
  - Recompute SHA-256 hash of the stored VC
  - Call `CredentialRegistry.getCredential(hash)` — confirm on-chain anchor exists
  - Call `RevocationRegistry.isRevoked(hash)` — check revocation status
  - Verify Ed25519 signature against institution's public key
  - Return full verification result (valid/invalid, reason, metadata, on-chain refs)
- [ ] Implement tamper detection: endpoint accepts optional `vc_json` body parameter — if present, compute hash of submitted VC and compare to on-chain anchor (detects externally modified credentials)
- [ ] `GET /credentials/:id/qr` — generate QR code PNG encoding the verification URL
- [ ] `GET /credentials/:id/share` — generate a time-unlimited shareable URL for the credential
- [ ] Verification activity logging: every call to `GET /verify/:id` logged (timestamp, IP masked, result)

#### Dev B Tasks
- [ ] Build public verification portal (`apps/verify`):
  - Landing: QR scanner (html5-qrcode) + manual URL/ID input
  - Results page — 3 states:
    - ✅ Valid: green card, institution, credential type, recipient, date, on-chain anchor link
    - ❌ Invalid (tampered): red card, "Credential data does not match blockchain record"
    - ❌ Revoked: red card, reason, revocation date, "Contact issuer for more information"
  - Mobile-optimized (employer scans from phone)
- [ ] Revocation UI in registrar dashboard:
  - "Revoke" button in credential detail → confirmation dialog (reason required) → revoke
  - Revoked credentials show status badge change and revocation reason
- [ ] Verification analytics panel in registrar dashboard:
  - Per-credential view count
  - Recent verification activity feed
- [ ] CSV export for issuance reports: date range picker → download CSV

#### Dev C Tasks
- [ ] Wallet — QR code sharing:
  - "Share" button on credential detail → generate QR code (`qrcode` npm) → display in modal
  - Copy link button → copies `https://dacs.example.com/verify/:id` to clipboard
- [ ] Wallet — credential list view:
  - Card grid of all credentials
  - Status badge (active / revoked / expired)
  - Search / filter by type
- [ ] Handle revoked credentials in wallet:
  - Credential stays visible but shows revocation banner with reason and date
  - "Download original VC" still available (student retains their record)
- [ ] Wallet — W3C VC JSON export:
  - "Export" button on credential detail → downloads `.json` file of the signed W3C VC
- [ ] PWA configuration (`next-pwa`):
  - Service Worker for offline credential viewing (wallet only)
  - `manifest.json` for home screen installation
  - Test: turn off network → previously viewed credentials still accessible

#### Sprint 3 Acceptance Criteria
- Employer scans QR code → verification result loads in < 10 seconds
- Modify credential JSON → verification returns ❌ Tampered
- Registrar revokes credential → wallet shows revocation notice → next verification returns ❌ Revoked
- Student exports credential as W3C VC JSON file
- Verification portal works on mobile (iPhone Safari, Android Chrome)

---

### Sprint 4 (Week 7–8) — Integration, Hardening & Green Light Demo
**Goal:** All flows integrated end-to-end. Mainnet deployed. Demo rehearsed and ready.

#### Dev A Tasks
- [ ] Deploy contracts to **Polygon Mainnet** — save verified addresses, link on PolygonScan
- [ ] Load test batch issuance: submit 1,000 credential batch → measure time to completion → must complete without errors
- [ ] Load test verification: 50 concurrent verification requests → all return in < 10 seconds
- [ ] Gas cost audit: log total POL spent per operation, document in `COST_ANALYSIS.md`
- [ ] Security review of API: JWT expiry, rate limiting (Fastify rate-limit), SQL injection (Prisma parameterized), input validation coverage
- [ ] Implement `GET /credentials` with pagination, filtering, sorting for registrar dashboard
- [ ] Write `DEPLOYMENT.md` — step-by-step from zero to running production environment
- [ ] Complete `ARCHITECTURE.md` — architecture diagram + decision rationale

#### Dev B Tasks
- [ ] End-to-end flow test: full user journey (issue → email → claim → wallet → share → verify → revoke → re-verify) — must complete without manual intervention
- [ ] WCAG 2.1 AA audit:
  - Keyboard navigation on all interactive elements
  - Screen reader labels (aria-label, aria-describedby) on all form fields and icons
  - Colour contrast ratios (shadcn/ui defaults pass; verify custom states)
- [ ] Error state coverage: network offline, contract call failed, invalid QR code, expired claim link, already-revoked credential
- [ ] Polish registrar dashboard: empty states, loading skeletons, confirmation dialogs
- [ ] Prepare Green Light Demo UI: fresh institution account, pre-loaded demo credentials, demo flow slide deck
- [ ] Cross-browser testing: Chrome, Firefox, Safari, Edge

#### Dev C Tasks
- [ ] Integration testing: `packages/vc-utils` — test sign → hash → anchor → verify round-trip with real Polygon Mainnet contract
- [ ] Implement credential expiration enforcement: if `expirationDate` is set and past, verification returns appropriate status
- [ ] Key rotation scaffold: `POST /institutions/:id/keys/rotate` — generates new keypair, stores old public key for historical credential verification, updates `did.json`
- [ ] Demo tamper-detection script: load a real issued credential → modify the `credentialSubject.name` field → call verify endpoint → confirm ❌ Invalid
- [ ] Final end-to-end integration test — the full Green Light checklist (below)
- [ ] Write `VC_LIFECYCLE.md` — how credentials are built, signed, anchored, verified, and revoked

---

## 6. Feature Breakdown by Priority

### Priority 1 — Green Light (Must Ship)
| Feature | Owner | Sprint |
|---|---|---|
| Smart contracts (anchor + revocation) on Polygon Amoy | Dev A | S1 |
| Veramo agent + DID:web + DID:key setup | Dev C | S1 |
| DCC microservices deployed (issuer-coordinator, signing-service, status-service-db) | Dev C | S1 |
| `POST /credentials/issue` — single issuance | Dev A | S2 |
| W3C VC generation + Ed25519 signing | Dev C | S2 |
| On-chain hash anchor (Polygon Amoy) | Dev A | S2 |
| Student claim flow (email → account → wallet) | Dev C | S2 |
| Credential detail view in wallet | Dev C | S2 |
| Credentials list in registrar dashboard | Dev B | S2 |
| Batch issuance (CSV, BullMQ, progress UI) | Dev A + Dev B | S2 |
| QR code + shareable URL generation | Dev A + Dev C | S3 |
| Public verification portal (QR scan + URL lookup) | Dev B | S3 |
| Tamper detection on verification | Dev A | S3 |
| Revocation endpoint + on-chain update | Dev A | S3 |
| Revocation UI in dashboard | Dev B | S3 |
| Revoked credential display in wallet | Dev C | S3 |
| Append-only audit log | Dev A | S2–S3 |
| Polygon Mainnet deployment | Dev A | S4 |
| End-to-end integration tested | All | S4 |
| Green Light Demo rehearsed | All | S4 |

### Priority 2 — Ship If Possible
| Feature | Owner | Sprint Target |
|---|---|---|
| Batch issuance error report (failed rows CSV) | Dev B | S2 |
| Verification activity analytics (view count) | Dev B | S3 |
| Multi-admin roles (Issuer / Revoker / Admin) | Dev A | S3 |
| Key rotation scaffold | Dev C | S4 |
| CSV issuance report export | Dev B | S3 |
| Credential expiration enforcement | Dev C | S4 |
| `GET /verify` — API endpoint for programmatic verification | Dev A | S3 |
| PWA offline wallet | Dev C | S3 |
| W3C VC JSON export | Dev C | S3 |

### Priority 3 — Stretch Goals (Post-Green-Light)
| Feature | Phase |
|---|---|
| LMS integration (Canvas or Moodle grade sync) | Phase 2 |
| Transcript generation | Phase 2 |
| OID4VCI credential exchange protocol | Phase 2 |
| IPFS migration for off-chain storage | Phase 2 |
| AWS KMS production key management | Phase 2 |
| Non-custodial wallet export (Sphereon/Altme) | Phase 2 |
| Zero-Knowledge Proof selective disclosure | Phase 3 |
| Multi-institution consortium chain | Phase 4 |
| LinkedIn credential sharing | Phase 2 |
| BitstringStatusList (W3C Recommendation) | Phase 2 |

---

## 7. Smart Contract Architecture

### CredentialRegistry.sol

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract CredentialRegistry is AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    struct CredentialAnchor {
        address issuer;
        uint256 issuedAt;
        bool exists;
    }

    // credentialHash → anchor metadata
    mapping(bytes32 => CredentialAnchor) private _credentials;

    event CredentialAnchored(
        bytes32 indexed credentialHash,
        address indexed issuer,
        uint256 issuedAt
    );

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ISSUER_ROLE, admin);
    }

    function anchorCredential(bytes32 credentialHash) external onlyRole(ISSUER_ROLE) {
        require(!_credentials[credentialHash].exists, "Already anchored");
        _credentials[credentialHash] = CredentialAnchor(msg.sender, block.timestamp, true);
        emit CredentialAnchored(credentialHash, msg.sender, block.timestamp);
    }

    function getCredential(bytes32 credentialHash)
        external view returns (address issuer, uint256 issuedAt, bool exists)
    {
        CredentialAnchor memory anchor = _credentials[credentialHash];
        return (anchor.issuer, anchor.issuedAt, anchor.exists);
    }
}
```

### RevocationRegistry.sol

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract RevocationRegistry is AccessControl {
    bytes32 public constant REVOKER_ROLE = keccak256("REVOKER_ROLE");

    struct RevocationRecord {
        bool revoked;
        uint256 revokedAt;
        string reason;
    }

    mapping(bytes32 => RevocationRecord) private _revocations;

    event CredentialRevoked(
        bytes32 indexed credentialHash,
        address indexed revoker,
        uint256 revokedAt,
        string reason
    );

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(REVOKER_ROLE, admin);
    }

    function revokeCredential(bytes32 credentialHash, string calldata reason)
        external onlyRole(REVOKER_ROLE)
    {
        require(!_revocations[credentialHash].revoked, "Already revoked");
        _revocations[credentialHash] = RevocationRecord(true, block.timestamp, reason);
        emit CredentialRevoked(credentialHash, msg.sender, block.timestamp, reason);
    }

    function isRevoked(bytes32 credentialHash) external view returns (bool, uint256, string memory) {
        RevocationRecord memory r = _revocations[credentialHash];
        return (r.revoked, r.revokedAt, r.reason);
    }
}
```

### What Goes On-Chain (No PII Ever)

```
anchorCredential() writes:
  - bytes32 credentialHash (SHA-256 of signed VC JSON)
  - msg.sender (institution wallet address)
  - block.timestamp

revokeCredential() writes:
  - revoked: true
  - revokedAt: block.timestamp
  - reason: string (e.g., "Academic misconduct")

NEVER on-chain: names, grades, emails, DIDs, program details
```

---

## 8. Data Models

### PostgreSQL Schema (Prisma)

```prisma
model Institution {
  id             String       @id @default(cuid())
  name           String
  did            String       @unique  // did:web:registrar.institution.edu
  website        String?
  signingKeyId   String       // Reference to active signing key
  createdAt      DateTime     @default(now())
  credentials    Credential[]
  signingKeys    SigningKey[]
  admins         Admin[]
}

model SigningKey {
  id             String      @id @default(cuid())
  institutionId  String
  institution    Institution @relation(fields: [institutionId], references: [id])
  publicKey      String      // Base64 Ed25519 public key
  encryptedPriv  String      // AES-256-GCM encrypted private key
  isActive       Boolean     @default(true)
  createdAt      DateTime    @default(now())
  rotatedAt      DateTime?
}

model Credential {
  id             String      @id @default(cuid())
  institutionId  String
  institution    Institution @relation(fields: [institutionId], references: [id])
  recipientName  String
  recipientEmail String
  recipientDid   String?     // did:key generated at claim time
  type           CredentialType
  title          String
  program        String?
  issuedAt       DateTime    @default(now())
  expiresAt      DateTime?
  status         CredentialStatus @default(ACTIVE)
  vcJson         String      // Full signed W3C VC JSON (encrypted at rest)
  vcHash         String      @unique  // SHA-256 hex — used for on-chain lookup
  anchorTxHash   String?     // Polygon transaction hash
  anchorBlock    Int?        // Polygon block number
  claimToken     String?     @unique  // One-time claim URL token
  claimedAt      DateTime?
  batchJobId     String?
  batchJob       BatchJob?   @relation(fields: [batchJobId], references: [id])
  revocation     Revocation?
  auditEntries   AuditLog[]
  verifications  VerificationLog[]
}

model Revocation {
  id             String     @id @default(cuid())
  credentialId   String     @unique
  credential     Credential @relation(fields: [credentialId], references: [id])
  reason         String
  revokedBy      String     // Admin id
  revokedAt      DateTime   @default(now())
  txHash         String?    // On-chain revocation tx
}

model BatchJob {
  id             String          @id @default(cuid())
  institutionId  String
  total          Int
  succeeded      Int             @default(0)
  failed         Int             @default(0)
  status         BatchJobStatus  @default(PENDING)
  createdAt      DateTime        @default(now())
  completedAt    DateTime?
  credentials    Credential[]
}

model WalletAccount {
  id             String     @id @default(cuid())
  email          String     @unique
  passwordHash   String
  did            String?    // did:key assigned at account creation
  createdAt      DateTime   @default(now())
}

model AuditLog {
  id             String     @id @default(cuid())
  credentialId   String?
  credential     Credential? @relation(fields: [credentialId], references: [id])
  actorId        String
  action         AuditAction
  metadata       Json?
  timestamp      DateTime   @default(now())
}

model VerificationLog {
  id             String     @id @default(cuid())
  credentialId   String
  credential     Credential @relation(fields: [credentialId], references: [id])
  result         Boolean
  failureReason  String?
  timestamp      DateTime   @default(now())
}

enum CredentialType  { CERTIFICATE BADGE }
enum CredentialStatus { ACTIVE REVOKED EXPIRED }
enum BatchJobStatus  { PENDING PROCESSING COMPLETED FAILED }
enum AuditAction     { ISSUED REVOKED CLAIMED VERIFIED KEY_ROTATED }
```

---

## 9. API Contract Summary

**Base URL:** `https://api.dacs.io/v1`
**Auth:** `Authorization: Bearer <jwt>` on all institutional endpoints
**Public:** `/verify/*` — no auth required

```
# Credential Issuance
POST   /credentials/issue           → Issue single credential
POST   /credentials/issue/batch     → Enqueue batch issuance
GET    /batches/:batch_id            → Poll batch progress

# Credential Management
GET    /credentials                  → List (filter: status, type, date, page, limit)
GET    /credentials/:id              → Get credential + current status
POST   /credentials/:id/revoke      → Revoke (body: { reason })
GET    /credentials/:id/qr          → QR code PNG for verification URL
GET    /credentials/:id/share       → Get shareable verification URL

# Public Verification (no auth)
GET    /verify/:id                   → Verify credential (checks signature + on-chain)
POST   /verify/:id                   → Verify with submitted VC JSON (tamper detection)

# Student Wallet
POST   /wallet/accounts              → Create wallet account
POST   /wallet/accounts/login        → Authenticate
GET    /wallet/credentials           → List student's credentials (auth: wallet JWT)
GET    /wallet/credentials/:id       → Get credential detail + share options
GET    /wallet/credentials/:id/export → Download W3C VC JSON

# Claim Flow
GET    /claim/:token                 → Get credential preview (public)
POST   /claim/:token/redeem          → Redeem claim (links to wallet account)

# Institution DID
GET    /.well-known/did.json         → Resolve institution did:web

# Reports
GET    /reports/issuance             → Issuance report (?from&to&format=csv|json)
GET    /reports/verifications        → Verification activity per credential
```

---

## 10. Environment & Infrastructure Setup

### Local Development (Docker Compose)

```yaml
services:
  api:
    build: ./apps/api
    ports: ["3001:3001"]
    depends_on: [postgres, redis]
    environment:
      DATABASE_URL: postgresql://dacs:dacs@postgres:5432/dacs
      REDIS_URL: redis://redis:6379
      POLYGON_RPC_URL: https://polygon-amoy.g.alchemy.com/v2/${ALCHEMY_KEY}
      CREDENTIAL_REGISTRY_ADDRESS: ${CREDENTIAL_REGISTRY_ADDRESS}
      REVOCATION_REGISTRY_ADDRESS: ${REVOCATION_REGISTRY_ADDRESS}
      SIGNING_KEY_ENCRYPTION_SECRET: ${SIGNING_KEY_ENCRYPTION_SECRET}
      JWT_SECRET: ${JWT_SECRET}
      RESEND_API_KEY: ${RESEND_API_KEY}

  worker:
    build: ./apps/api
    command: node dist/worker.js
    depends_on: [postgres, redis]
    environment: *api-env

  postgres:
    image: postgres:16-alpine
    ports: ["5432:5432"]
    environment:
      POSTGRES_DB: dacs
      POSTGRES_USER: dacs
      POSTGRES_PASSWORD: dacs

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]
```

### Required Environment Variables

```bash
# Blockchain
POLYGON_RPC_URL=                     # Alchemy Amoy or Mainnet URL
POLYGON_PRIVATE_KEY=                 # Deployer wallet private key
CREDENTIAL_REGISTRY_ADDRESS=         # Deployed contract address
REVOCATION_REGISTRY_ADDRESS=         # Deployed contract address

# Database
DATABASE_URL=                        # PostgreSQL connection string

# Queue
REDIS_URL=                          # Redis connection string

# Security
JWT_SECRET=                         # 256-bit random secret
SIGNING_KEY_ENCRYPTION_SECRET=       # Master key for Ed25519 key encryption

# Email
RESEND_API_KEY=                     # Resend API key

# App
API_BASE_URL=                       # e.g. https://api.dacs.io/v1
WALLET_BASE_URL=                    # e.g. https://wallet.dacs.io
VERIFY_BASE_URL=                    # e.g. https://verify.dacs.io
```

---

## 11. Definition of Done — Green Light Demo

The demo is considered complete only when all of the following can be demonstrated live, with zero manual intervention:

### The Full Flow (in order)

- [ ] **Registrar issues a certificate** via dashboard form in < 30 seconds
  - Credential appears in dashboard list with status "Active"
  - On-chain anchor transaction visible on PolygonScan
- [ ] **Student receives claim email** with claim link
- [ ] **Student claims credential** — clicks link → creates wallet → credential appears
  - Wallet shows credential metadata, institution name, on-chain tx link
- [ ] **Student shares via QR code** — generates QR on-screen
- [ ] **Employer verifies** — scans QR → verification portal loads → shows ✅ Valid in < 10 seconds
  - Issuer name, credential type, recipient name, date, on-chain block reference visible
- [ ] **Registrar revokes credential** — enters reason → on-chain tx confirmed
  - Wallet shows revocation notice immediately
- [ ] **Employer re-verifies** — scans same QR → shows ❌ Revoked with reason and date
- [ ] **Tamper detection** — modify `credentialSubject.name` in VC JSON → re-verify → shows ❌ Invalid, data mismatch

### The Numbers

- [ ] Batch of 50 credentials issued in < 5 minutes (target: < 2 minutes)
- [ ] Verification completes in < 10 seconds (including Polygon on-chain lookup)
- [ ] Zero manual steps between issuance and employer verification

### The Statement

> *"This is how your graduates prove their degrees forever — even if your university closes tomorrow."*

---

## 12. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Polygon RPC rate limits block batch processing | Medium | High | Alchemy free tier: 300 req/sec. Batch anchor calls with 200ms delay between chunks. Use event polling not constant RPC calls. |
| Ed25519 signing bottleneck at scale | Low | Medium | Local signing: ~50μs/credential. 1000 creds = ~50ms. Non-issue. AWS KMS: 300 sign/sec. Mitigated by BullMQ concurrency cap. |
| DCC microservices version conflicts with custom code | Medium | Medium | Pin DCC to specific commit hash in Docker Compose. Run DCC integration tests in Week 1 before building on top. |
| `@digitalbazaar/vc` JSON-LD document loader complexity | High | Medium | Use Veramo JWT VCs for MVP. Layer in @digitalbazaar DataIntegrityProof as a second signing path in Sprint 3 only if time permits. |
| Polygon Amoy testnet instability | Low | Medium | Fund Mainnet wallet in Week 1. If Amoy unstable, fast-track to Mainnet for demos. |
| Student claim email lands in spam | Medium | Medium | Configure Resend with custom domain SPF/DKIM. Use pre-heated domain. Test with Gmail + Outlook in Sprint 2. |
| 8-week timeline slips | Medium | High | P1 features are hard scope. P2 features are dropped before P1 is cut. DCC saves 4–5 weeks — protect that head start. |
| Smart contract vulnerability | Low | Critical | Use only OpenZeppelin audited code. No custom math. No external calls in state-changing functions. Testnet deploy → manual audit → Mainnet. |

---

## 13. Post-MVP Roadmap (Phases 2–4)

### Phase 2 — Production Grade (3 months post-MVP)
- **Transcript generation** — generate PDF transcript from issued credentials
- **OID4VCI credential exchange** — standard wallet protocol (Sphereon SDK)
- **IPFS migration** — move off-chain VC storage to encrypted IPFS (Pinata/Storacha)
- **AWS KMS** — replace local key files with HSM-backed Ed25519 signing
- **BitstringStatusList** — W3C Recommendation revocation list (replaces simple mapping)
- **Non-custodial wallet export** — move credentials to Sphereon or Altme mobile wallets
- **LinkedIn sharing** — share credential badge to LinkedIn profile
- **SIS integrations** — Canvas LMS grade sync, manual transcript upload
- **Multi-admin roles** — full RBAC (Issuer / Revoker / Admin / Viewer)
- **Key rotation (full)** — rotate institution signing keys, preserve historical verification

### Phase 3 — Privacy & Scale (6 months post-MVP)
- **Zero-Knowledge Proof selective disclosure** — prove age without revealing birthdate, prove GPA range without revealing exact grade
- **did:webvh** — verifiable DID history for institutions (replacing did:web)
- **Credential stackability** — combine micro-credentials into composite degree records
- **Multi-institution consortium** — shared revocation list across partner universities

### Phase 4 — Ecosystem (12 months post-MVP)
- **Employer API + ATS webhooks** — push verification results to Workday, Greenhouse
- **Multi-institution governance** — on-chain voting for consortium parameter changes
- **Mobile native apps** — iOS + Android (React Native, share VC utilities from monorepo)
- **Cross-border credential recognition** — align with EU EBSI standards
- **Accreditation body reporting** — automated audit exports for SACSCOC, WASC, etc.

---

*Document version: 1.0 · Sprint start: March 30, 2026 · Team Lead: [Your Name]*  
*Stack finalized. Architecture decisions locked. Do not change blockchain, VC library, or monorepo structure mid-sprint without team lead approval.*
