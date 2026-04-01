# DACS Standards Index

This folder contains documented standards for the DACS project.

## Areas

| Area | Description |
|------|-------------|
| [global](./global/) | Cross-cutting conventions |
| [global/tech-stack.md](./global/tech-stack.md) | Technology choices and rationale |
| [api](./api/) | API design patterns |
| [database](./database/) | Data modeling and queries |
| [typescript](./typescript/) | TypeScript coding standards |
| [contracts](./contracts/) | Smart contract patterns |
| [testing](./testing/) | Testing conventions |

## Standards Created

| File | Description |
|------|-------------|
| `global/monorepo.md` | Monorepo structure, pnpm workspaces, Turborepo |
| `global/tech-stack.md` | Complete tech stack with decisions and rationale |
| `api/request-response-patterns.md` | API envelope, error codes, endpoints |
| `database/entity-patterns.md` | Prisma schema patterns, entities, enums |
| `typescript/coding-standards.md` | TypeScript config, naming, patterns |
| `contracts/smart-contracts.sol` | Solidity contracts, access control, testing |
| `testing/conventions.md` | Unit/integration/E2E patterns, coverage targets |

## Adding New Standards

1. Identify a pattern that is repeated, unusual, or non-obvious
2. Draft the standard in the relevant folder
3. Add entry to this index
4. Keep standards concise — lead with the rule, explain why if needed
