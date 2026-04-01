# Database Entity Patterns

## Prisma Schema Conventions

All database models use Prisma ORM with PostgreSQL.

### Model Naming

- PascalCase: `Institution`, `Credential`, `SigningKey`
- No prefixes: `Credential`, not `DacsCredential`
- Relations: Use descriptive relation names

## Core Entities

### Institution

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
```

### SigningKey

```prisma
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
```

### Credential

```prisma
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
```

### Revocation

```prisma
model Revocation {
  id             String     @id @default(cuid())
  credentialId   String     @unique
  credential     Credential @relation(fields: [credentialId], references: [id])
  reason         String
  revokedBy      String     // Admin id
  revokedAt      DateTime   @default(now())
  txHash         String?    // On-chain revocation tx
}
```

### BatchJob

```prisma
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
```

### WalletAccount

```prisma
model WalletAccount {
  id             String     @id @default(cuid())
  email          String     @unique
  passwordHash   String
  did            String?    // did:key assigned at account creation
  createdAt      DateTime   @default(now())
  credentials    Credential[]
}
```

### AuditLog

```prisma
model AuditLog {
  id             String     @id @default(cuid())
  credentialId   String?
  credential     Credential? @relation(fields: [credentialId], references: [id])
  actorId        String
  action         AuditAction
  metadata       Json?
  timestamp      DateTime   @default(now())
}
```

### VerificationLog

```prisma
model VerificationLog {
  id             String     @id @default(cuid())
  credentialId   String
  credential     Credential @relation(fields: [credentialId], references: [id])
  result         Boolean
  failureReason  String?
  timestamp      DateTime   @default(now())
}
```

## Enums

```prisma
enum CredentialType  { CERTIFICATE BADGE }
enum CredentialStatus { ACTIVE REVOKED EXPIRED }
enum BatchJobStatus  { PENDING PROCESSING COMPLETED FAILED }
enum AuditAction     { ISSUED REVOKED CLAIMED VERIFIED KEY_ROTATED }
```

## Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Table/Model | PascalCase | `Institution` |
| Column | snake_case | `created_at` |
| Relation | camelCase | `institution` |
| Enum | PascalCase | `CredentialType` |
| Enum value | UPPER_SNAKE | `ACTIVE` |

## Indexes

Create indexes for:

- Foreign keys: `credential(institution_id)`
- Lookups: `credential(vc_hash)`, `credential(claim_token)`
- Filtering: `credential(status)`, `credential(type)`
- Sorting: `credential(issued_at)`
- Unique: `institution(did)`, `credential(vc_hash)`

## Timestamps

Always include:

```prisma
createdAt DateTime @default(now())
updatedAt DateTime @updatedAt
```

## Soft Deletes

Use status field, not actual deletes:

```prisma
status CredentialStatus @default(ACTIVE)
// NOT: deletedAt DateTime?
```

## JSON Fields

Use JSONB for flexible data:

```prisma
metadata Json?  // For audit log context, decision packet data
tags     Json? // For market tags
```

## Immutability

For audit-critical tables, add database trigger:

```sql
-- Prevent UPDATE/DELETE on decision_packets
CREATE RULE decision_packets_no_update AS ON UPDATE TO decision_packets DO INSTEAD NOTHING;
CREATE RULE decision_packets_no_delete AS ON DELETE TO decision_packets DO INSTEAD NOTHING;
```
