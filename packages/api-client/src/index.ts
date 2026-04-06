/**
 * API Client for DACS
 * 
 * Typed fetch wrapper with Zod validation
 */

import { z } from 'zod';

// =======================
// API Configuration
// =======================

export interface ApiClientOptions {
  baseUrl: string;
  getToken: () => string | null;
}

// =======================
// Zod Schemas
// =======================

// Credential types
export const CredentialTypeSchema = z.enum(['CERTIFICATE', 'BADGE']);
export type CredentialType = z.infer<typeof CredentialTypeSchema>;

export const CredentialStatusSchema = z.enum(['ACTIVE', 'REVOKED', 'EXPIRED']);
export type CredentialStatus = z.infer<typeof CredentialStatusSchema>;

// Issue credential request/response
export const IssueCredentialRequestSchema = z.object({
  recipientName: z.string().min(1),
  recipientEmail: z.string().email(),
  type: CredentialTypeSchema,
  title: z.string().min(1),
  program: z.string().optional(),
  issueDate: z.string().optional(),
  expiryDate: z.string().optional(),
});
export type IssueCredentialRequest = z.infer<typeof IssueCredentialRequestSchema>;

export const IssueCredentialResponseSchema = z.object({
  credential_id: z.string(),
  status: z.string(),
  anchor_tx: z.string(),
  claim_url: z.string(),
  vc_hash: z.string(),
});
export type IssueCredentialResponse = z.infer<typeof IssueCredentialResponseSchema>;

// Batch issue request/response
export const BatchIssueRequestSchema = z.object({
  credentials: z.array(IssueCredentialRequestSchema).min(1).max(1000),
});
export type BatchIssueRequest = z.infer<typeof BatchIssueRequestSchema>;

export const BatchIssueResponseSchema = z.object({
  batch_id: z.string(),
  total: z.number(),
  status: z.string(),
});
export type BatchIssueResponse = z.infer<typeof BatchIssueResponseSchema>;

export const BatchJobSchema = z.object({
  id: z.string(),
  total: z.number(),
  succeeded: z.number(),
  failed: z.number(),
  status: z.enum(['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED']),
  createdAt: z.string(),
  completedAt: z.string().nullable(),
});
export type BatchJob = z.infer<typeof BatchJobSchema>;

export const BatchProgressResponseSchema = z.object({
  batch_id: z.string(),
  total: z.number(),
  succeeded: z.number(),
  failed: z.number(),
  status: z.string(),
  jobs: z.array(z.object({
    id: z.string(),
    status: z.string(),
    credentialId: z.string().optional(),
  })).optional(),
});
export type BatchProgressResponse = z.infer<typeof BatchProgressResponseSchema>;

// Credential list
export const CredentialSchema = z.object({
  id: z.string(),
  recipientName: z.string(),
  recipientEmail: z.string(),
  type: CredentialTypeSchema,
  title: z.string(),
  program: z.string().nullable(),
  status: CredentialStatusSchema,
  issuedAt: z.string(),
  expiresAt: z.string().nullable(),
  anchorTxHash: z.string().nullable(),
});
export type Credential = z.infer<typeof CredentialSchema>;

export const CredentialListResponseSchema = z.object({
  credentials: z.array(CredentialSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});
export type CredentialListResponse = z.infer<typeof CredentialListResponseSchema>;

// Error response
export const ApiErrorSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
  details: z.array(z.string()).optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// =======================
// API Client Class
// =======================

export class DacsApiClient {
  private baseUrl: string;
  private getToken: () => string | null;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.getToken = options.getToken;
  }

  /**
   * Make authenticated API request with Zod validation
   */
  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    schema?: z.ZodType<T>
  ): Promise<T> {
    const token = this.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    const response = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (schema) {
      return schema.parse(data);
    }
    
    return data as T;
  }

  /**
   * Issue a single credential
   */
  async issueCredential(request: IssueCredentialRequest): Promise<IssueCredentialResponse> {
    return this.request<IssueCredentialResponse>(
      'POST',
      '/v1/credentials/issue',
      request,
      IssueCredentialResponseSchema
    );
  }

  /**
   * Issue multiple credentials in batch
   */
  async issueBatch(request: BatchIssueRequest): Promise<BatchIssueResponse> {
    return this.request<BatchIssueResponse>(
      'POST',
      '/v1/credentials/issue/batch',
      request,
      BatchIssueResponseSchema
    );
  }

  /**
   * Get batch job progress
   */
  async getBatchProgress(batchId: string): Promise<BatchProgressResponse> {
    return this.request<BatchProgressResponse>(
      'GET',
      `/v1/batches/${batchId}`,
      undefined,
      BatchProgressResponseSchema
    );
  }

  /**
   * List credentials with filters
   */
  async listCredentials(params?: {
    status?: CredentialStatus;
    type?: CredentialType;
    page?: number;
    limit?: number;
  }): Promise<CredentialListResponse> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.type) query.set('type', params.type);
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    
    return this.request<CredentialListResponse>(
      'GET',
      `/v1/credentials?${query.toString()}`,
      undefined,
      CredentialListResponseSchema
    );
  }

  /**
   * Get credential by ID
   */
  async getCredential(id: string): Promise<Credential> {
    return this.request<Credential>(
      'GET',
      `/v1/credentials/${id}`,
      undefined,
      CredentialSchema
    );
  }
}

// =======================
// Helper to create client
// =======================

export function createApiClient(baseUrl: string, getToken: () => string | null): DacsApiClient {
  return new DacsApiClient({ baseUrl, getToken });
}

// Types are exported directly above — no separate types module needed.