# Product Mission

## The Green Light in One Sentence

A registrar issues a tamper-proof credential in under 30 seconds. A student claims it in a digital wallet. An employer verifies it in under 10 seconds via QR code. A forged credential fails. No registrar is ever called again.

## Problem

Academic credentials (diplomas, transcripts, certificates) are easily forged. Current verification requires expensive, time-consuming manual processes. Employers cannot trust presented credentials without calling the issuing institution.

## Target Users

**Primary:** Students and graduates who earn academic credentials and need a way to store, share, and prove the authenticity of their achievements.

**Secondary:**
- Registrars and academic administrators who issue credentials
- Employers and HR departments who verify credentials

## What This Is NOT

- A document manager or PDF generator
- A grade management system
- A blockchain-for-blockchain's-sake project
- A native mobile app (web-only for MVP)

## Solution

DACS (Decentralized Academic Credentialing System) provides:

| Claim | How the Demo Proves It |
|---|---|
| Credentials are tamper-proof | Modify a credential JSON → verification returns Invalid |
| Verification is trustless | Employer verifies via QR with zero account, zero API key, zero phone call |
| Students own their records | Credential persists in wallet even if issuing institution goes offline |
| Revocation is instant | Registrar revokes → employer sees Revoked on next scan |

### Key Differentiators

- **Blockchain-anchored credentials**: SHA-256 hash anchored to Polygon PoS — tamper-proof and publicly verifiable
- **Student-owned wallets**: Digital wallet to store and control credentials, share via QR or URL
- **W3C Verifiable Credentials**: Open standard (VC 2.0) for interoperability across institutions and borders
- **Trustless verification**: Any employer worldwide can verify with zero account and zero API call
