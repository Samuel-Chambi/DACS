import { describe, it, expect } from 'vitest'
import { LocalSigningService, signingService } from './SigningService'

describe('LocalSigningService', () => {
  const service = new LocalSigningService()
  const testSecret = 'test-encryption-secret'

  describe('generateKeyPair', () => {
    it('should generate a valid Ed25519 key pair', () => {
      const keyPair = service.generateKeyPair()

      expect(keyPair.publicKey).toBeDefined()
      expect(keyPair.privateKey).toBeDefined()
      expect(typeof keyPair.publicKey).toBe('string')
      expect(typeof keyPair.privateKey).toBe('string')
    })

    it('should generate unique key pairs each time', () => {
      const pair1 = service.generateKeyPair()
      const pair2 = service.generateKeyPair()

      expect(pair1.publicKey).not.toBe(pair2.publicKey)
      expect(pair1.privateKey).not.toBe(pair2.privateKey)
    })
  })

  describe('encryptPrivateKey / decryptPrivateKey', () => {
    it('should encrypt and decrypt a private key successfully', () => {
      const keyPair = service.generateKeyPair()
      const encrypted = service.encryptPrivateKey(keyPair.privateKey, testSecret)
      const decrypted = service.decryptPrivateKey(encrypted, testSecret)

      expect(decrypted).toBe(keyPair.privateKey)
    })

    it('should produce different ciphertext for same key (random IV)', () => {
      const keyPair = service.generateKeyPair()
      const encrypted1 = service.encryptPrivateKey(keyPair.privateKey, testSecret)
      const encrypted2 = service.encryptPrivateKey(keyPair.privateKey, testSecret)

      expect(encrypted1).not.toBe(encrypted2)
    })

    it('should fail decryption with wrong secret', () => {
      const keyPair = service.generateKeyPair()
      const encrypted = service.encryptPrivateKey(keyPair.privateKey, testSecret)

      expect(() => service.decryptPrivateKey(encrypted, 'wrong-secret')).toThrow()
    })
  })

  describe('sign / verify', () => {
    it('should sign and verify data successfully', () => {
      const keyPair = service.generateKeyPair()
      const data = 'Hello, DACS!'
      const signature = service.sign(data, keyPair.privateKey)
      const isValid = service.verify(data, signature, keyPair.publicKey)

      expect(isValid).toBe(true)
    })

    it('should reject signature for tampered data', () => {
      const keyPair = service.generateKeyPair()
      const data = 'Hello, DACS!'
      const signature = service.sign(data, keyPair.privateKey)
      const isValid = service.verify('Tampered data', signature, keyPair.publicKey)

      expect(isValid).toBe(false)
    })

    it('should reject signature with wrong public key', () => {
      const keyPair1 = service.generateKeyPair()
      const keyPair2 = service.generateKeyPair()
      const data = 'Hello, DACS!'
      const signature = service.sign(data, keyPair1.privateKey)
      const isValid = service.verify(data, signature, keyPair2.publicKey)

      expect(isValid).toBe(false)
    })
  })

  describe('hash', () => {
    it('should produce consistent SHA-256 hashes', () => {
      const data = 'test data'
      const hash1 = service.hash(data)
      const hash2 = service.hash(data)

      expect(hash1).toBe(hash2)
      expect(hash1.length).toBe(64) // 32 bytes = 64 hex chars
    })

    it('should produce different hashes for different inputs', () => {
      const hash1 = service.hash('data1')
      const hash2 = service.hash('data2')

      expect(hash1).not.toBe(hash2)
    })
  })

  describe('full sign-verify round-trip', () => {
    it('should complete full cycle: generate → encrypt → decrypt → sign → verify', () => {
      const keyPair = service.generateKeyPair()
      const encrypted = service.encryptPrivateKey(keyPair.privateKey, testSecret)
      const decrypted = service.decryptPrivateKey(encrypted, testSecret)
      const data = JSON.stringify({ credential: 'test', recipient: 'John Doe' })
      const signature = service.sign(data, decrypted)
      const isValid = service.verify(data, signature, keyPair.publicKey)

      expect(isValid).toBe(true)
    })
  })
})

describe('signingService singleton', () => {
  it('should be an instance of LocalSigningService', () => {
    expect(signingService).toBeInstanceOf(LocalSigningService)
  })
})
