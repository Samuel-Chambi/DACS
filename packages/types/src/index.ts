/**
 * Shared TypeScript types for DACS
 */

// Credential types
export type CredentialType = 'CERTIFICATE' | 'BADGE';
export type CredentialStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export interface Credential {
  id: string;
  recipientName: string;
  recipientEmail: string;
  type: CredentialType;
  title: string;
  program?: string;
  status: CredentialStatus;
  issuedAt: string;
  expiresAt?: string;
  anchorTxHash?: string;
}

export interface IssueCredentialRequest {
  recipientName: string;
  recipientEmail: string;
  type: CredentialType;
  title: string;
  program?: string;
  issueDate?: string;
  expiryDate?: string;
}

export interface IssueCredentialResponse {
  credential_id: string;
  status: string;
  anchor_tx: string;
  claim_url: string;
  vc_hash: string;
}

export interface BatchIssueRequest {
  credentials: IssueCredentialRequest[];
}

export interface BatchIssueResponse {
  batch_id: string;
  total: number;
  status: string;
}

export interface BatchProgressResponse {
  batch_id: string;
  total: number;
  succeeded: number;
  failed: number;
  status: string;
  jobs?: {
    id: string;
    status: string;
    credentialId?: string;
  }[];
}