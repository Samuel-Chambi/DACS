# Tech Stack

## Monorepo Structure

```
dacs/
├── apps/
│   ├── registrar/     # Admin dashboard (Next.js 15)
│   ├── wallet/       # Student PWA (Next.js 15)
│   ├── verify/       # Public verification portal (Next.js 15 SSR)
│   └── api/          # Backend REST API (Node.js + Fastify)
├── packages/
│   ├── ui/           # Shared shadcn/ui components
│   ├── api-client/   # Typed fetch + Zod
│   ├── types/        # Shared TypeScript + Zod validators
│   ├── vc-utils/     # VC signing, verification, formatting
│   └── contracts/    # Hardhat + Solidity
├── infra/            # Docker Compose, deployment configs
└── docs/            # Documentation
```

## Frontend

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router + Turbopack) | SSR, SSG, PWA support |
| UI Components | shadcn/ui (Radix UI + Tailwind CSS) | Accessible, copy-paste ownership |
| Data Fetching | TanStack Query v5 | Server state, caching, optimistic updates |
| Forms | React Hook Form + Zod | Performant, type-safe |
| Tables | TanStack Table v8 | Sorting, filtering, pagination |
| QR Scanner | html5-qrcode | Camera access, no native app |
| PWA | next-pwa | Service Worker, offline support |
| Icons | Lucide React | Consistent, tree-shakeable |
| Toasts | Sonner | Best-in-class, shadcn/ui compatible |

## Backend

| Layer | Choice | Why |
|---|---|---|
| Runtime | Node.js 22 LTS + TypeScript 5.x | Shared language across stack |
| Web Framework | Fastify 5 | 3× faster than Express, native TypeScript |
| ORM | Prisma 7 | Schema-first, type-safe queries |
| Database | PostgreSQL 16 | ACID, JSON columns for VC blobs |
| Queue | BullMQ + Redis 7 | Batch issuance, retries, progress |
| Auth | JWT (jsonwebtoken) + bcrypt | Stateless, simple |
| Validation | Zod 3 | TypeScript-first, shared with frontend |
| Logging | Pino | Structured JSON, Fastify-native |
| Email | Resend | Developer-first API, React Email |

## Blockchain / VC Layer

| Layer | Choice | Why |
|---|---|---|
| Chain | Polygon PoS | Public verifiability, ~$0.0002/tx, ~5s finality |
| Testnet | Amoy (Polygon) | Official testnet |
| Contract Framework | Hardhat | TypeScript-native, best plugin ecosystem |
| Contract Libraries | OpenZeppelin Contracts v5 | AccessControl, battle-tested |
| Web3 Client | ethers.js v6 | TypeScript-native, active maintenance |
| VC Framework | Veramo 7.x | DID + VC lifecycle management |
| W3C VC 2.0 | @digitalbazaar/vc + eddsa-rdfc-2022 | DataIntegrityProof compliance |
| DID (Institutions) | did:web | DNS+HTTPS trust, key rotation |
| DID (Students) | did:key | Zero infrastructure, deterministic |
| Signature | Ed25519 (EdDSA) | Fastest, smallest signatures |
| Hash | SHA-256 | Credential fingerprinting |
| Open Source Base | MIT DCC (issuer-coordinator, signing-service) | 4-5 weeks saved |

## Infrastructure

| Layer | Choice |
|---|---|
| Containerization | Docker + Docker Compose |
| Monorepo Tooling | Turborepo + pnpm workspaces |
| CI/CD | GitHub Actions |
| API Deployment | Railway or Render |
| Frontend Deployment | Vercel |
| Blockchain RPC | Alchemy (Amoy + Mainnet) |
