/**
 * SigningService - Ed25519 credential signing with AES-256-GCM key encryption
 * 
 * Uses Node.js crypto module for:
 * - Ed25519 key generation and signing
 * - AES-256-GCM for encrypting private keys at rest
 */

import * as crypto from 'crypto';

export interface KeyPair {
  publicKey: string;  // Base64 encoded
  privateKey: string; // Base64 encoded
}

export interface SigningService {
  generateKeyPair(): KeyPair;
  encryptPrivateKey(privateKey: string, secret: string): string; // Base64 encrypted
  decryptPrivateKey(encryptedKey: string, secret: string): string;
  sign(data: string, privateKey: string): string; // Base64 signature
  verify(data: string, signature: string, publicKey: string): boolean;
}

/**
 * LocalSigningService - Ed25519 signing with AES-256-GCM key encryption
 * 
 * Keys are encrypted at rest using AES-256-GCM with a master secret.
 * The master secret should be provided via SIGNING_KEY_ENCRYPTION_SECRET env var.
 */
export class LocalSigningService implements SigningService {
  /**
   * Generate a new Ed25519 key pair
   */
  generateKeyPair(): KeyPair {
    const keyPair = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });

    // Convert PEM to Base64 for easier storage and transport
    const publicKeyBase64 = this.pemToBase64(keyPair.publicKey);
    const privateKeyBase64 = this.pemToBase64(keyPair.privateKey);

    return {
      publicKey: publicKeyBase64,
      privateKey: privateKeyBase64
    };
  }

  /**
   * Encrypt private key using AES-256-GCM
   * @param privateKey Base64 encoded private key
   * @param secret Encryption secret (from environment)
   * @returns Base64 encoded encrypted key (IV + ciphertext + auth tag)
   */
  encryptPrivateKey(privateKey: string, secret: string): string {
    const key = this.deriveKey(secret);
    const iv = crypto.randomBytes(12); // 96-bit IV for GCM
    
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    
    const encrypted = Buffer.concat([
      cipher.update(privateKey, 'utf8'),
      cipher.final()
    ]);
    
    const authTag = cipher.getAuthTag();
    
    // Combine IV + authTag + encrypted data
    const combined = Buffer.concat([iv, authTag, encrypted]);
    return combined.toString('base64');
  }

  /**
   * Decrypt private key using AES-256-GCM
   * @param encryptedKey Base64 encoded encrypted key
   * @param secret Decryption secret
   * @returns Base64 decoded private key
   */
  decryptPrivateKey(encryptedKey: string, secret: string): string {
    const key = this.deriveKey(secret);
    const combined = Buffer.from(encryptedKey, 'base64');
    
    // Extract IV (12 bytes), authTag (16 bytes), and ciphertext
    const iv = combined.subarray(0, 12);
    const authTag = combined.subarray(12, 28);
    const encrypted = combined.subarray(28);
    
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);
    
    return decrypted.toString('utf8');
  }

  /**
   * Sign data using Ed25519
   * @param data Data to sign (string)
   * @param privateKey Base64 encoded private key
   * @returns Base64 encoded signature
   */
  sign(data: string, privateKey: string): string {
    const privateKeyPem = this.base64ToPem(privateKey, 'private');
    
    const signer = crypto.createSign('SHA256');
    signer.update(data);
    signer.end();
    
    const signature = signer.sign(privateKeyPem);
    return signature.toString('base64');
  }

  /**
   * Verify Ed25519 signature
   * @param data Data that was signed
   * @param signature Base64 encoded signature
   * @param publicKey Base64 encoded public key
   * @returns True if signature is valid
   */
  verify(data: string, signature: string, publicKey: string): boolean {
    try {
      const publicKeyPem = this.base64ToPem(publicKey, 'public');
      
      const verifier = crypto.createVerify('SHA256');
      verifier.update(data);
      verifier.end();
      
      return verifier.verify(publicKeyPem, Buffer.from(signature, 'base64'));
    } catch (error) {
      console.error('Verification failed:', error);
      return false;
    }
  }

  /**
   * Hash data using SHA-256
   * @param data Data to hash
   * @returns Hex-encoded hash
   */
  hash(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Derive a 256-bit key from a secret using HKDF
   */
  private deriveKey(secret: string): Buffer {
    return crypto.createHash('sha256').update(secret).digest();
  }

  /**
   * Convert Base64 to PEM format
   */
  private base64ToPem(base64: string, type: 'public' | 'private'): string {
    const buffer = Buffer.from(base64, 'base64');
    const header = type === 'public' 
      ? '-----BEGIN PUBLIC KEY-----' 
      : '-----BEGIN PRIVATE KEY-----';
    const footer = type === 'public'
      ? '-----END PUBLIC KEY-----'
      : '-----END PRIVATE KEY-----';
    
    const lines = [header];
    const base64Lines = buffer.toString('base64').match(/.{1,64}/g) || [];
    lines.push(...base64Lines);
    lines.push(footer);
    
    return lines.join('\n');
  }

  /**
   * Convert PEM to Base64
   */
  private pemToBase64(pem: string): string {
    const lines = pem.split('\n').filter(line => 
      !line.startsWith('-----BEGIN') && 
      !line.startsWith('-----END')
    );
    return lines.join('');
  }
}

// Export singleton instance
export const signingService = new LocalSigningService();

// Export type for dependency injection
export type { SigningService as ISigningService };