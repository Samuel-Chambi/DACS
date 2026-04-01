# Tech Stack Standards

## Frontend

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router + Turbopack) | SSR, SSG, PWA support, largest ecosystem |
| UI Components | shadcn/ui (Radix UI + Tailwind CSS) | Accessible, copy-paste ownership, dashboard templates |
| Data Fetching | TanStack Query v5 | Server state management, caching, optimistic updates |
| Forms | React Hook Form + Zod | Performant, type-safe, minimal re-renders |
| Tables | TanStack Table v8 | Sorting, filtering, pagination for credentials list |
| QR Scanner | html5-qrcode | Camera access, no native app required |
| Icons | Lucide React | Consistent, tree-shakeable |
| Toasts | Sonner | Best-in-class shadcn/ui compatible |
| PWA | next-pwa | Service Worker, offline credential viewing |

## Backend

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js 22 LTS + TypeScript 5.x | Shared language across stack |
| Web Framework | Fastify 5 | 3× faster than Express, native TypeScript, schema validation |
| ORM | Prisma 7 | Schema-first, type-safe queries, auto-migration |
| Database | PostgreSQL 16 | ACID, JSON columns for VC blobs, battle-tested |
| Queue | BullMQ + Redis 7 | Batch issuance, retries, progress tracking |
| Auth | JWT (jsonwebtoken) + bcrypt | Stateless, simple to implement |
| Validation | Zod 3 | TypeScript-first schema validation, shared with frontend |
| Logging | Pino | Structured JSON logs, Fastify-native |
| Email | Resend | Developer-first API, React Email templates |
| QR Generation | qrcode npm | Simple, no dependencies |

## Blockchain / VC Layer

| Layer | Choice | Why |
|---|---|---|
| Chain | Polygon PoS | Public verifiability, ~$0.0002/tx, ~5s finality, zero infra |
| Testnet | Amoy (Polygon) | Official Polygon testnet (Mumbai deprecated) |
| Smart Contract Language | Solidity 0.8.x | Stable, audited OpenZeppelin support |
| Contract Framework | Hardhat | TypeScript-native, best plugin ecosystem |
| Contract Libraries | OpenZeppelin Contracts v5 | AccessControl, battle-tested security patterns |
| Web3 Client | ethers.js v6 | TypeScript-native, active maintenance |
| Contract Testing | Hardhat + Chai + hardhat-gas-reporter | Standard pipeline |
| VC Framework | Veramo 7.x | DID + VC lifecycle management |
| W3C VC 2.0 | @digitalbazaar/vc + eddsa-rdfc-2022 | DataIntegrityProof compliance |
| Credential Format (MVP) | JWT-based VC (Veramo default) | Fastest path, 1-2 days to first issuance |
| Credential Format (P2) | JSON-LD DataIntegrityProof | W3C 2.0 strict compliance |
| DID (Institutions) | did:web | DNS+HTTPS trust, key rotation |
| DID (Students) | did:key | Zero infrastructure, deterministic, instant creation |
| Signature | Ed25519 (EdDSA) | PRD requirement, fastest, smallest signatures |
| Hash | SHA-256 | Credential fingerprinting |
| Open Source Base | MIT DCC (issuer-coordinator, signing-service) | 4-5 weeks saved, MIT license |

## Infrastructure

| Layer | Choice |
|---|---|
| Containerization | Docker + Docker Compose |
| Monorepo Tooling | Turborepo + pnpm workspaces |
| CI/CD | GitHub Actions |
| API Deployment | Railway or Render |
| Frontend Deployment | Vercel |
| Blockchain RPC | Alchemy (Amoy + Mainnet) |
