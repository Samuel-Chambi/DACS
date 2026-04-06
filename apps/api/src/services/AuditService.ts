/**
 * Audit Service - Logging for DACS
 * 
 * Records all credential operations:
 * - ISSUED: When a credential is created
 * - REVOKED: When a credential is revoked
 * - CLAIMED: When a student claims their credential
 * - VERIFIED: When verification occurs
 * - KEY_ROTATED: When signing key is rotated
 */

import { randomBytes } from 'crypto';

// Audit action types (matches Prisma enum)
export type AuditAction = 'ISSUED' | 'REVOKED' | 'CLAIMED' | 'VERIFIED' | 'KEY_ROTATED';

// Audit entry interface
export interface AuditEntry {
  id: string;
  credentialId?: string;
  institutionId?: string;
  actorId: string;
  action: AuditAction;
  metadata?: Record<string, any>;
  timestamp: Date;
}

// In-memory audit log store (for development)
// TODO: Replace with Prisma database integration
class InMemoryAuditStore {
  private logs: AuditEntry[] = [];
  
  add(entry: Omit<AuditEntry, 'id' | 'timestamp'>): AuditEntry {
    const auditEntry: AuditEntry = {
      ...entry,
      id: `audit_${randomBytes(8).toString('hex')}`,
      timestamp: new Date()
    };
    this.logs.push(auditEntry);
    return auditEntry;
  }
  
  getByCredential(credentialId: string): AuditEntry[] {
    return this.logs.filter(log => log.credentialId === credentialId);
  }
  
  getByInstitution(institutionId: string): AuditEntry[] {
    return this.logs.filter(log => log.institutionId === institutionId);
  }
  
  getByActor(actorId: string): AuditEntry[] {
    return this.logs.filter(log => log.actorId === actorId);
  }
  
  getByAction(action: AuditAction): AuditEntry[] {
    return this.logs.filter(log => log.action === action);
  }
  
  getAll(limit: number = 100): AuditEntry[] {
    return this.logs.slice(-limit).reverse();
  }
  
  getCount(): number {
    return this.logs.length;
  }
}

// Singleton instance
export const auditStore = new InMemoryAuditStore();

/**
 * Create an audit log entry
 */
export function logAudit(
  action: AuditAction,
  options: {
    credentialId?: string;
    institutionId?: string;
    actorId: string;
    metadata?: Record<string, any>;
  }
): AuditEntry {
  const entry = auditStore.add({
    credentialId: options.credentialId,
    institutionId: options.institutionId,
    actorId: options.actorId,
    action: action,
    metadata: options.metadata
  });
  
  console.log(`[AUDIT] ${action} - Actor: ${options.actorId}`, {
    credentialId: options.credentialId,
    institutionId: options.institutionId,
    metadata: options.metadata
  });
  
  return entry;
}

/**
 * Log credential issuance
 */
export function logIssuance(
  credentialId: string,
  institutionId: string,
  actorId: string,
  metadata?: Record<string, any>
): AuditEntry {
  return logAudit('ISSUED', {
    credentialId,
    institutionId,
    actorId,
    metadata: {
      ...metadata,
      action: 'credential_issued'
    }
  });
}

/**
 * Log credential revocation
 */
export function logRevocation(
  credentialId: string,
  institutionId: string,
  actorId: string,
  reason: string
): AuditEntry {
  return logAudit('REVOKED', {
    credentialId,
    institutionId,
    actorId,
    metadata: { reason }
  });
}

/**
 * Log credential claim
 */
export function logClaim(
  credentialId: string,
  actorId: string,
  walletId: string
): AuditEntry {
  return logAudit('CLAIMED', {
    credentialId,
    actorId,
    metadata: { walletId }
  });
}

/**
 * Log verification event
 */
export function logVerification(
  credentialId: string,
  result: 'valid' | 'invalid' | 'revoked',
  metadata?: Record<string, any>
): AuditEntry {
  return logAudit('VERIFIED', {
    credentialId,
    actorId: 'public', // Verifications are from public users
    metadata: {
      result,
      ...metadata
    }
  });
}

/**
 * Log key rotation
 */
export function logKeyRotation(
  institutionId: string,
  actorId: string,
  keyId: string,
  reason?: string
): AuditEntry {
  return logAudit('KEY_ROTATED', {
    institutionId,
    actorId,
    metadata: {
      keyId,
      reason
    }
  });
}