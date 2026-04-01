# API Design Patterns

## Request/Response Envelope

All API responses use this structure:

```typescript
// Success response
{ "success": true, "data": { ... } }

// Error response
{ "success": false, "error": { "code": "...", "message": "..." } }
```

- Frontend always checks `success` first, then reads `data` or `error`
- Error responses must include both code and message
- Success responses omit the error field entirely

## Error Codes

Use error codes: `AUTH_001`, `DB_001`, `VAL_001`, `CRED_001`, `VERIF_001`

Format: `AREA_NUMBER`

| Prefix | Area |
|--------|------|
| AUTH | Authentication/Authorization |
| DB | Database operations |
| VAL | Validation errors |
| CRED | Credential operations |
| VERIF | Verification errors |
| MARKET | Market operations |
| TRADE | Trading operations |

## HTTP Status Codes

| Code | Usage |
|------|-------|
| 200 | Success (GET, PATCH) |
| 201 | Created (POST) |
| 204 | No Content (DELETE) |
| 400 | Validation error |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Resource not found |
| 409 | Conflict (duplicate, already exists) |
| 422 | Business logic error |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

## Pagination

List endpoints use cursor-based pagination:

```typescript
// Request
GET /resources?limit=20&cursor=abc123

// Response
{
  "success": true,
  "data": [...],
  "pagination": {
    "nextCursor": "xyz789",
    "hasMore": true
  }
}
```

- Default limit: 20
- Max limit: 100

## API Versioning

- Base URL: `/api/v1`
- Version in URL path, not headers
- Backwards-compatible changes: minor version bump
- Breaking changes: major version bump

## Authentication

### Operator (Dashboard)

```typescript
// Header
Authorization: Bearer <jwt_token>

// Cookie (recommended)
sentinel_session: <http_only_cookie>
```

### Agent/Issuer

```typescript
// Headers for signed requests
X-Agent-Id: <agent_id>
X-Timestamp: <unix_timestamp>
X-Signature: <ed25519_signature>

// Canonical message format:
// timestamp + method + path + SHA256(body)
```

## Public Endpoints

- `/verify/*` — No authentication required
- `/claim/:token` — No authentication required
- `/health` — No authentication required

## REST Resources

```
# Credential Issuance
POST   /credentials/issue           → Issue single credential
POST   /credentials/issue/batch     → Enqueue batch issuance
GET    /batches/:batch_id            → Poll batch progress

# Credential Management
GET    /credentials                  → List (filter: status, type, date, page, limit)
GET    /credentials/:id              → Get credential + current status
POST   /credentials/:id/revoke      → Revoke (body: { reason })
GET    /credentials/:id/qr          → QR code PNG
GET    /credentials/:id/share       → Get shareable verification URL

# Public Verification
GET    /verify/:id                   → Verify credential
POST   /verify/:id                   → Verify with submitted VC JSON

# Student Wallet
POST   /wallet/accounts              → Create wallet account
POST   /wallet/accounts/login        → Authenticate
GET    /wallet/credentials           → List student's credentials
GET    /wallet/credentials/:id       → Get credential detail

# Claim Flow
GET    /claim/:token                 → Get credential preview
POST   /claim/:token/redeem          → Redeem claim

# Reports
GET    /reports/issuance             → Issuance report
```

## Request Validation

Use Zod for schema validation:

```typescript
import { z } from 'zod';

const IssueCredentialSchema = z.object({
  recipientName: z.string().min(1).max(255),
  recipientEmail: z.string().email(),
  credentialType: z.enum(['CERTIFICATE', 'BADGE']),
  title: z.string().min(1).max(500),
  program: z.string().optional(),
  issuedAt: z.string().datetime(),
  expiresAt: z.string().datetime().optional(),
});
```

## Naming Conventions

- Endpoints: kebab-case (`/credential-issue`, not `/credentialIssue`)
- Query params: snake_case (`issue_date`, not `issueDate`)
- Request body: camelCase
- Response body: camelCase
