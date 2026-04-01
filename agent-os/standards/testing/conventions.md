# Testing Conventions

## Test Philosophy

- **Test behavior, not implementation**
- **Write tests before code** (TDD for critical paths)
- **Each test should verify one thing**
- **Tests should be deterministic and isolated**

## Test Structure

### Unit Tests

```typescript
describe('CredentialService', () => {
  let service: CredentialService;
  let mockRepository: Mock<CredentialRepository>;
  let mockSigner: Mock<CredentialSigner>;

  beforeEach(() => {
    mockRepository = new Mock();
    mockSigner = new Mock();
    service = new CredentialService(mockRepository, mockSigner);
  });

  describe('createCredential', () => {
    it('should create and sign a credential', async () => {
      // Arrange
      const data = { recipientName: 'John', title: 'Bachelor' };
      mockSigner.setup(s => s.sign(It.IsAny())).resolves('signed_vc');
      mockRepository.setup(r => r.save(It.IsAny())).resolves({ id: '1', ...data });

      // Act
      const result = await service.createCredential(data);

      // Assert
      expect(result.id).to.exist;
      mockSigner.verify(s => s.sign(It.IsAny()), Times.Once);
    });

    it('should throw ValidationError for invalid data', async () => {
      // Arrange
      const data = { recipientName: '', title: 'Bachelor' };

      // Act & Assert
      await expect(service.createCredential(data)).rejects.toThrow(ValidationError);
    });
  });
});
```

### Integration Tests

```typescript
describe('Credential API', () => {
  const app = createTestApp();

  beforeAll(async () => {
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /credentials/issue', () => {
    it('should issue credential and return 201', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/v1/credentials/issue',
        payload: validCredentialPayload,
      });

      expect(response.statusCode).to.equal(201);
      expect(response.json()).to.have.property('credential_id');
    });
  });
});
```

### E2E Tests (Playwright)

```typescript
import { test, expect } from '@playwright/test';

test.describe('Credential Issuance Flow', () => {
  test('should issue credential and show in wallet', async ({ page }) => {
    // Login as registrar
    await page.goto('/login');
    await page.fill('[name=email]', 'admin@test.com');
    await page.click('button[type=submit]');

    // Navigate to issue page
    await page.click('text=Issue Credential');
    await page.fill('[name=recipientName]', 'John Doe');
    await page.fill('[name=recipientEmail]', 'john@test.com');
    await page.click('button[type=submit]');

    // Verify success
    await expect(page.locator('.toast-success')).toBeVisible();
  });
});
```

## Test Organization

```
src/
├── __tests__/
│   ├── unit/
│   │   ├── services/
│   │   │   └── credential-service.test.ts
│   │   ├── repositories/
│   │   └── utils/
│   ├── integration/
│   │   ├── api/
│   │   │   └── credential-api.test.ts
│   │   └── database/
│   └── e2e/
│       └── flows/
│           └── issuance-flow.test.ts
├── __fixtures__/
│   ├── credentials/
│   └── users/
└── __mocks__/
    ├── repositories/
    └── services/
```

## Coverage Targets

| Component | Target | Test Type |
|-----------|--------|-----------|
| CredentialRegistry.sol | 100% | Hardhat + Chai |
| RevocationRegistry.sol | 100% | Hardhat + Chai |
| CredentialService | 90%+ | Unit + Integration |
| VerificationService | 90%+ | Unit + Integration |
| API Controllers | 70%+ | Integration |
| Frontend Flows | 0% (optional) | E2E |

## Test Data

### Fixtures

```typescript
// __fixtures__/credentials/index.ts
export const validCredential = {
  recipientName: 'John Doe',
  recipientEmail: 'john@example.com',
  credentialType: 'CERTIFICATE',
  title: 'Bachelor of Science in Computer Science',
  program: 'Computer Science',
  issuedAt: new Date().toISOString(),
};

export const credentialWithInvalidEmail = {
  ...validCredential,
  recipientEmail: 'invalid-email',
};
```

### Factories

```typescript
// __tests__/factories/credential.ts
function createCredential(overrides = {}) {
  return {
    id: generateId(),
    recipientName: 'Test User',
    recipientEmail: 'test@example.com',
    status: 'ACTIVE' as const,
    issuedAt: new Date(),
    ...overrides,
  };
}
```

## Mocking

### Repository Mocks

```typescript
const mockRepository = {
  findById: jest.fn(),
  findByHash: jest.fn(),
  save: jest.fn(),
  update: jest.fn(),
};
```

### Service Mocks

```typescript
// Use library like Mockable or manual mocks
const mockSigner = {
  sign: jest.fn().mockResolvedValue('signed_vc'),
  verify: jest.fn().mockResolvedValue(true),
};
```

## Test Utilities

```typescript
// __tests__/utils/index.ts
export async function cleanDatabase() {
  await prisma.credential.deleteMany();
  await prisma.institution.deleteMany();
}

export function generateId() {
  return `cred_${Math.random().toString(36).substr(2, 9)}`;
}

export async function waitFor(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
```

## CI/CD Testing

```yaml
# .github/workflows/test.yml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: pnpm/action-setup@v2
      - uses: actions/checkout@v4
      - run: pnpm install
      - run: pnpm turbo run lint
      - run: pnpm turbo run test
      - run: pnpm turbo run build
```

## Running Tests

```bash
# All tests
pnpm test

# Unit tests only
pnpm turbo run test --filter=@dacs/api

# With coverage
pnpm turbo run test --coverage

# Watch mode
pnpm turbo run test --watch

# E2E tests
pnpm playwright test
```
