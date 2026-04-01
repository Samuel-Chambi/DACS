# Monorepo Conventions

## Package Naming

All packages scope: `@dacs/<package-name>`

```json
{
  "name": "@dacs/api-client",
  "private": true,
  "version": "0.1.0"
}
```

- Apps: `@dacs/api`, `@dacs/registrar`, `@dacs/wallet`, `@dacs/verify`
- Packages: `@dacs/types`, `@dacs/ui`, `@dacs/api-client`, `@dacs/vc-utils`, `@dacs/contracts`

## Versioning

- Follow semantic versioning
- All packages start at `0.1.0`
- All packages marked `private: true` until ready to publish

## Workspace Structure

```
dacs/
├── apps/
│   ├── registrar/      # Admin dashboard — Next.js 15 App Router
│   ├── wallet/         # Student PWA — Next.js 15 App Router
│   ├── verify/         # Public verification portal — Next.js 15 SSR
│   └── api/            # Backend REST API — Node.js + Fastify
├── packages/
│   ├── ui/             # Shared shadcn/ui components (Radix + Tailwind)
│   ├── api-client/      # Typed API client (fetch + Zod schemas)
│   ├── types/          # Shared TypeScript types + Zod validators
│   ├── vc-utils/       # VC signing, verification, formatting utilities
│   └── contracts/       # Hardhat project — Solidity + scripts + tests
├── infra/              # Docker Compose, deployment configs
├── docs/               # Documentation
├── scripts/            # Build/dev scripts
├── turbo.json          # Turborepo configuration
└── pnpm-workspace.yaml # pnpm workspaces
```

## Tooling

- Package manager: **pnpm** (with workspaces)
- Build tool: **Turborepo** — shared build pipeline, task orchestration
- Linting: **ESLint + Prettier** (centralized)
- TypeScript: Strict mode enabled
