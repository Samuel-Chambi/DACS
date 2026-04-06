// Re-export types from index
export type {
  CredentialType,
  CredentialStatus,
  IssueCredentialRequest,
  IssueCredentialResponse,
  BatchIssueRequest,
  BatchIssueResponse,
  BatchJob,
  BatchProgressResponse,
  Credential,
  CredentialListResponse,
  ApiError,
} from './index.js';

export { DacsApiClient, createApiClient } from './index.js';

// Re-export Zod schemas for validation
export {
  CredentialTypeSchema,
  CredentialStatusSchema,
  IssueCredentialRequestSchema,
  IssueCredentialResponseSchema,
  BatchIssueRequestSchema,
  BatchIssueResponseSchema,
  BatchJobSchema,
  BatchProgressResponseSchema,
  CredentialSchema,
  CredentialListResponseSchema,
  ApiErrorSchema,
} from './index.js';