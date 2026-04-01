/**
 * BullMQ Worker Service
 * 
 * Processes batch credential issuance jobs:
 * - Sign credential
 * - Anchor to Polygon (when contracts ready)
 * - Store in database
 * - Trigger claim email
 */

import { Worker, Job } from 'bullmq';
import { signingService } from '../services/SigningService.js';
import prisma from '../lib/prisma.js';
import { randomBytes } from 'crypto';

// Job data types
export interface CredentialJobData {
  batchId: string;
  credentialId: string;
  recipientName: string;
  recipientEmail: string;
  type: 'CERTIFICATE' | 'BADGE';
  title: string;
  program?: string;
  issuerDID: string;
  institutionId: string;
}

export interface CredentialJobResult {
  success: boolean;
  credentialId: string;
  vcHash?: string;
  anchorTxHash?: string;
  claimUrl?: string;
  error?: string;
}

// Worker configuration
const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

const QUEUE_NAME = 'credential-issuance';

// Process individual credential job
async function processCredentialJob(job: Job<CredentialJobData>): Promise<CredentialJobResult> {
  const data = job.data;
  
  console.log(`Processing credential ${data.credentialId} for ${data.recipientEmail}`);
  
  try {
    // 1. Generate Ed25519 key pair for signing
    const keyPair = signingService.generateKeyPair();
    
    // 2. Build W3C VC payload
    const vcPayload = {
      '@context': [
        'https://www.w3.org/2018/credentials/v1',
        'https://schema.org'
      ],
      type: ['VerifiableCredential', data.type],
      issuer: {
        id: data.issuerDID
      },
      credentialSubject: {
        id: `did:key:${randomBytes(16).toString('hex')}`,
        name: data.recipientName,
        email: data.recipientEmail,
        credential: {
          type: data.type,
          title: data.title,
          program: data.program
        }
      },
      issuanceDate: new Date().toISOString()
    };
    
    // 3. Sign credential
    const vcString = JSON.stringify(vcPayload);
    const signature = signingService.sign(vcString, keyPair.privateKey);
    
    // 4. Add proof to VC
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
    
    // 5. Compute SHA-256 hash for on-chain anchor
    const vcHash = signingService.hash(JSON.stringify(signedVC));
    
    // 6. TODO: Anchor to Polygon (when contracts deployed)
    // const anchorTx = await anchorCredentialOnChain(vcHash, data.institutionId);
    const anchorTxHash = `0x${randomBytes(32).toString('hex')}`; // Placeholder
    
    // 7. Generate claim token and URL
    const claimToken = randomBytes(32).toString('hex');
    const claimUrl = `${process.env.WALLET_BASE_URL || 'http://localhost:3002'}/claim/${claimToken}`;
    
    // 8. Store in database via Prisma
    try {
      await prisma.credential.create({
        data: {
          id: data.credentialId,
          institutionId: data.institutionId,
          recipientName: data.recipientName,
          recipientEmail: data.recipientEmail,
          type: data.type,
          title: data.title,
          program: data.program,
          status: 'ACTIVE',
          vcJson: JSON.stringify(signedVC),
          vcHash,
          anchorTxHash,
          claimToken,
          batchJobId: data.batchId,
          issuedAt: new Date()
        }
      });
      
      // Update batch job succeeded count
      await prisma.batchJob.update({
        where: { id: data.batchId },
        data: { succeeded: { increment: 1 } }
      });
      
    } catch (dbError) {
      console.error(`Failed to store credential ${data.credentialId}:`, dbError);
      throw dbError; // Re-throw to mark job as failed
    }
    
    // 9. TODO: Trigger claim email via Resend
    // await resend.emails.send({ ... });
    
    console.log(`Credential ${data.credentialId} issued successfully. VC Hash: ${vcHash}`);
    
    return {
      success: true,
      credentialId: data.credentialId,
      vcHash,
      anchorTxHash,
      claimUrl
    };
    
  } catch (error) {
    console.error(`Failed to process credential ${data.credentialId}:`, error);
    
    // Update batch job failed count
    try {
      await prisma.batchJob.update({
        where: { id: data.batchId },
        data: { failed: { increment: 1 } }
      });
    } catch (updateError) {
      console.error('Failed to update batch job failed count:', updateError);
    }
    
    return {
      success: false,
      credentialId: data.credentialId,
      error: (error as Error).message
    };
  }
}

// Create the worker
export const credentialWorker = new Worker<CredentialJobData, CredentialJobResult>(
  QUEUE_NAME,
  processCredentialJob,
  {
    connection,
    concurrency: 5, // Process 5 jobs concurrently
    removeOnComplete: {
      count: 1000,
      age: 3600 // Keep last 1000 completed jobs for 1 hour
    },
    removeOnFail: {
      count: 5000,
      age: 86400 // Keep last 5000 failed jobs for 1 day
    }
  }
);

// Worker events
credentialWorker.on('completed', (job, result) => {
  console.log(`Job ${job.id} completed:`, result.success ? 'SUCCESS' : 'FAILED');
});

credentialWorker.on('failed', (job, error) => {
  console.error(`Job ${job?.id} failed:`, error.message);
});

credentialWorker.on('error', (error) => {
  console.error('Worker error:', error);
});

// Export queue name for adding jobs
export { QUEUE_NAME };

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing worker...');
  await credentialWorker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, closing worker...');
  await credentialWorker.close();
  process.exit(0);
});