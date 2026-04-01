/**
 * Credential Routes - POST /credentials/issue and related endpoints
 * 
 * Implements the issuance pipeline for Sprint 2
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { signingService } from '../services/SigningService.js';
import { randomBytes } from 'crypto';

// Zod schemas for request validation
const issueCredentialSchema = z.object({
  recipientName: z.string().min(1),
  recipientEmail: z.string().email(),
  type: z.enum(['CERTIFICATE', 'BADGE']),
  title: z.string().min(1),
  program: z.string().optional(),
  issueDate: z.string().optional(), // ISO date string
  expiryDate: z.string().optional(), // ISO date string
});

const batchIssueSchema = z.object({
  credentials: z.array(issueCredentialSchema).min(1).max(1000),
});

// Types for request bodies
interface IssueCredentialBody {
  recipientName: string;
  recipientEmail: string;
  type: 'CERTIFICATE' | 'BADGE';
  title: string;
  program?: string;
  issueDate?: string;
  expiryDate?: string;
}

interface BatchIssueBody {
  credentials: IssueCredentialBody[];
}

interface BatchJobParams {
  batch_id: string;
}

// Placeholder for vc-utils functions (to be implemented by Dev C)
// These will be replaced with actual imports when vc-utils is ready

function buildCredentialPayload(
  recipient: { name: string; email: string },
  metadata: { type: string; title: string; program?: string },
  issuerDID: string
): object {
  // This is a placeholder - Dev C will implement the actual W3C VC format
  return {
    '@context': [
      'https://www.w3.org/2018/credentials/v1',
      'https://schema.org'
    ],
    type: ['VerifiableCredential', metadata.type],
    issuer: {
      id: issuerDID
    },
    credentialSubject: {
      id: `did:key:${randomBytes(16).toString('hex')}`,
      name: recipient.name,
      email: recipient.email,
      ...metadata
    },
    issuanceDate: new Date().toISOString()
  };
}

async function signCredentialJson(
  vcPayload: object,
  privateKey: string
): Promise<string> {
  // Sign the VC JSON string
  const vcString = JSON.stringify(vcPayload);
  return signingService.sign(vcString, privateKey);
}

// Helper to generate claim token
function generateClaimToken(): string {
  return randomBytes(32).toString('hex');
}

// Register credential routes
export async function credentialRoutes(fastify: FastifyInstance) {
  
  /**
   * POST /credentials/issue
   * Issue a single credential
   */
  fastify.post<{ Body: IssueCredentialBody }>(
    '/credentials/issue',
    {
      preHandler: [fastify.authenticate],
      schema: {
        body: issueCredentialSchema
      }
    },
    async (request: FastifyRequest<{ Body: IssueCredentialBody }>, reply: FastifyReply) => {
      try {
        const { 
          recipientName, 
          recipientEmail, 
          type, 
          title, 
          program,
          issueDate,
          expiryDate 
        } = request.body;
        
        // Get institution from JWT
        const institutionId = (request.user as any).institutionId;
        const issuerDID = (request.user as any).did || 'did:web:example.edu';
        
        // Generate new key pair for this credential (in production, use stored keys)
        const keyPair = signingService.generateKeyPair();
        
        // Build W3C VC payload
        const vcPayload = buildCredentialPayload(
          { name: recipientName, email: recipientEmail },
          { type, title, program },
          issuerDID
        );
        
        // Sign credential
        const signature = await signCredentialJson(vcPayload, keyPair.privateKey);
        
        // Add proof to VC
        const signedVC = {
          ...vcPayload,
          proof: {
            type: 'Ed25519Signature2020',
            created: new Date().toISOString(),
            proofPurpose: 'assertionMethod',
            verificationMethod: keyPair.publicKey,
            signature: signature
          }
        };
        
        // Compute SHA-256 hash of signed VC
        const vcHash = signingService.hash(JSON.stringify(signedVC));
        
        // TODO: Anchor to Polygon (when contracts are deployed)
        // const anchorTx = await anchorCredentialOnChain(vcHash, institutionId);
        const anchorTxHash = `0x${randomBytes(32).toString('hex')}`; // Placeholder
        
        // Generate claim token
        const claimToken = generateClaimToken();
        
        // Build response
        const claimUrl = `${process.env.WALLET_BASE_URL || 'http://localhost:3002'}/claim/${claimToken}`;
        
        // TODO: Store in database with Prisma
        // TODO: Send claim email via Resend
        
        return reply.code(201).send({
          credential_id: `cred_${randomBytes(8).toString('hex')}`,
          status: 'issued',
          anchor_tx: anchorTxHash,
          claim_url: claimUrl,
          vc_hash: vcHash
        });
        
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({ 
          error: 'Failed to issue credential',
          message: (error as Error).message 
        });
      }
    }
  );
  
  /**
   * POST /credentials/issue/batch
   * Issue multiple credentials at once
   */
  fastify.post<{ Body: BatchIssueBody }>(
    '/credentials/issue/batch',
    {
      preHandler: [fastify.authenticate],
      schema: {
        body: batchIssueSchema
      }
    },
    async (request: FastifyRequest<{ Body: BatchIssueBody }>, reply: FastifyReply) => {
      try {
        const { credentials } = request.body;
        
        // Validate all records upfront
        const errors: string[] = [];
        credentials.forEach((cred, index) => {
          const result = issueCredentialSchema.safeParse(cred);
          if (!result.success) {
            errors.push(`Row ${index + 1}: ${result.error.message}`);
          }
        });
        
        if (errors.length > 0) {
          return reply.code(422).send({
            error: 'Validation failed',
            details: errors
          });
        }
        
        // Generate batch ID
        const batchId = `batch_${randomBytes(8).toString('hex')}`;
        
        // TODO: Enqueue BullMQ jobs for each credential
        // For now, return batch info
        return reply.code(202).send({
          batch_id: batchId,
          total: credentials.length,
          status: 'processing'
        });
        
      } catch (error) {
        request.log.error(error);
        return reply.code(500).send({ 
          error: 'Failed to create batch',
          message: (error as Error).message 
        });
      }
    }
  );
  
  /**
   * GET /batches/:batch_id
   * Get batch progress
   */
  fastify.get<{ Params: BatchJobParams }>(
    '/batches/:batch_id',
    {
      preHandler: [fastify.authenticate]
    },
    async (request: FastifyRequest<{ Params: BatchJobParams }>, reply: FastifyReply) => {
      const { batch_id } = request.params;
      
      // TODO: Query batch job from database
      // Placeholder response
      return {
        batch_id,
        total: 0,
        succeeded: 0,
        failed: 0,
        status: 'PENDING'
      };
    }
  );
  
  /**
   * GET /credentials
   * List credentials (with filters)
   */
  fastify.get(
    '/credentials',
    {
      preHandler: [fastify.authenticate]
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      // TODO: Implement with pagination, filtering
      return {
        credentials: [],
        total: 0,
        page: 1,
        limit: 20
      };
    }
  );
  
  /**
   * GET /credentials/:id
   * Get credential detail
   */
  fastify.get(
    '/credentials/:id',
    {
      preHandler: [fastify.authenticate]
    },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      const { id } = request.params;
      
      // TODO: Fetch from database
      return {
        id,
        status: 'ACTIVE'
      };
    }
  );
}