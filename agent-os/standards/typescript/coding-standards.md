# TypeScript Coding Standards

## TypeScript Configuration

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "resolveJsonModule": true,
    "allowSyntheticDefaultImports": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

## Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Files | kebab-case | `credential-service.ts` |
| Classes | PascalCase | `CredentialService` |
| Interfaces | PascalCase | `ICredential` |
| Types | PascalCase | `CredentialStatus` |
| Enums | PascalCase | `CredentialType` |
| Functions | camelCase | `createCredential()` |
| Variables | camelCase | `const credential` |
| Constants | UPPER_SNAKE | `MAX_BATCH_SIZE` |
| Boolean | is/has/should prefix | `isActive`, `hasPermission` |

## Types

### Use Type Aliases for Unions

```typescript
// Good
type CredentialStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

// Bad
enum CredentialStatus {
  ACTIVE = 'ACTIVE',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED',
}
```

### Use Interfaces for Objects

```typescript
interface Credential {
  id: string;
  title: string;
  recipientName: string;
  status: CredentialStatus;
  issuedAt: Date;
}
```

### Use Zod for Runtime Validation

```typescript
import { z } from 'zod';

const CredentialSchema = z.object({
  id: z.string().cuid(),
  title: z.string().min(1).max(500),
  recipientName: z.string().min(1).max(255),
  status: z.enum(['ACTIVE', 'REVOKED', 'EXPIRED']),
  issuedAt: z.string().datetime(),
});

type Credential = z.infer<typeof CredentialSchema>;
```

## Imports

### Order

1. Node built-ins (`fs`, `path`)
2. External packages (`@dacs/...`, `zod`, `fastify`)
3. Relative imports (`../`, `./`)

```typescript
import { readFile } from 'fs/promises';
import { z } from 'zod';
import { FastifyInstance } from 'fastify';
import { CredentialService } from '../services/credential-service';
import { InstitutionRepository } from './institution-repository';
```

### Barrel Files

Use barrel files (`index.ts`) for clean exports:

```typescript
// services/index.ts
export * from './credential-service.js';
export * from './institution-service.js';
export * from './verification-service.js';
```

## Functions

### Prefer arrow functions for callbacks

```typescript
// Good
const activeCredentials = credentials.filter(c => c.status === 'ACTIVE');

// Bad
const activeCredentials = credentials.filter(function(c) {
  return c.status === 'ACTIVE';
});
```

### Use async/await over Promises

```typescript
// Good
async function createCredential(data: CreateCredentialDTO): Promise<Credential> {
  const signed = await signCredential(payload);
  const saved = await repository.save(signed);
  return saved;
}
```

### Explicit Return Types for Public Functions

```typescript
// Good
export async function getCredential(id: string): Promise<Credential | null> {
  return repository.findById(id);
}
```

## Error Handling

### Custom Error Classes

```typescript
class AppError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

class ValidationError extends AppError {
  constructor(message: string) {
    super('VAL_001', message, 400);
  }
}

class NotFoundError extends AppError {
  constructor(resource: string) {
    super('NOT_FOUND', `${resource} not found`, 404);
  }
}
```

### Try-Catch with Context

```typescript
async function createCredential(data: CreateCredentialDTO): Promise<Credential> {
  try {
    return await repository.save(data);
  } catch (error) {
    throw new AppError(
      'DB_001',
      'Failed to create credential',
      500,
      { originalError: error }
    );
  }
}
```

## Null Handling

### Use Optional Chaining

```typescript
// Good
const name = user?.profile?.name?.first;

// Bad
const name = user && user.profile && user.profile.name && user.profile.name.first;
```

### Use Nullish Coalescing

```typescript
// Good
const name = user.name ?? 'Anonymous';

// Bad
const name = user.name || 'Anonymous';
```

## Composition

### Dependency Injection

```typescript
interface CredentialServiceDeps {
  repository: CredentialRepository;
  signer: CredentialSigner;
  eventBus: EventBus;
}

function createCredentialService(deps: CredentialServiceDeps) {
  return {
    async create(data: CreateCredentialDTO): Promise<Credential> {
      // Use deps.repository, deps.signer, deps.eventBus
    },
  };
}
```

### Repository Pattern

```typescript
interface ICredentialRepository {
  findById(id: string): Promise<Credential | null>;
  findByHash(hash: string): Promise<Credential | null>;
  save(credential: Credential): Promise<Credential>;
  update(id: string, data: Partial<Credential>): Promise<Credential>;
}

class PrismaCredentialRepository implements ICredentialRepository {
  // Implementation
}
```

## Testing Types

```typescript
// Mock types
type MockRepository<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => Promise<infer R>
    ? jest.Mock<Promise<R>, Parameters<T[K]>>
    : never;
};
```

## File Structure

```
src/
├── index.ts           # Barrel exports
├── main.ts            # Entry point
├── types/             # Type definitions
│   └── credential.ts
├── schemas/            # Zod schemas
│   └── credential.ts
├── repositories/       # Data access
│   └── credential-repository.ts
├── services/           # Business logic
│   └── credential-service.ts
├── handlers/           # HTTP handlers
│   └── credential-handler.ts
├── utils/             # Utility functions
│   └── validation.ts
└── errors/            # Error classes
    └── app-error.ts
```
