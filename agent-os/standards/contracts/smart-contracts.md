# Smart Contract Patterns

## Contract Structure

### CredentialRegistry.sol

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract CredentialRegistry is AccessControl {
    bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");

    struct CredentialAnchor {
        address issuer;
        uint256 issuedAt;
        bool exists;
    }

    mapping(bytes32 => CredentialAnchor) private _credentials;

    event CredentialAnchored(
        bytes32 indexed credentialHash,
        address indexed issuer,
        uint256 issuedAt
    );

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ISSUER_ROLE, admin);
    }

    function anchorCredential(bytes32 credentialHash) external onlyRole(ISSUER_ROLE) {
        require(!_credentials[credentialHash].exists, "Already anchored");
        _credentials[credentialHash] = CredentialAnchor(msg.sender, block.timestamp, true);
        emit CredentialAnchored(credentialHash, msg.sender, block.timestamp);
    }

    function getCredential(bytes32 credentialHash)
        external view returns (address issuer, uint256 issuedAt, bool exists)
    {
        CredentialAnchor memory anchor = _credentials[credentialHash];
        return (anchor.issuer, anchor.issuedAt, anchor.exists);
    }
}
```

### RevocationRegistry.sol

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract RevocationRegistry is AccessControl {
    bytes32 public constant REVOKER_ROLE = keccak256("REVOKER_ROLE");

    struct RevocationRecord {
        bool revoked;
        uint256 revokedAt;
        string reason;
    }

    mapping(bytes32 => RevocationRecord) private _revocations;

    event CredentialRevoked(
        bytes32 indexed credentialHash,
        address indexed revoker,
        uint256 revokedAt,
        string reason
    );

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(REVOKER_ROLE, admin);
    }

    function revokeCredential(bytes32 credentialHash, string calldata reason)
        external onlyRole(REVOKER_ROLE)
    {
        require(!_revocations[credentialHash].revoked, "Already revoked");
        _revocations[credentialHash] = RevocationRecord(true, block.timestamp, reason);
        emit CredentialRevoked(credentialHash, msg.sender, block.timestamp, reason);
    }

    function isRevoked(bytes32 credentialHash) external view returns (bool, uint256, string memory) {
        RevocationRecord memory r = _revocations[credentialHash];
        return (r.revoked, r.revokedAt, r.reason);
    }
}
```

## Access Control

Use OpenZeppelin AccessControl for role-based permissions:

```solidity
import "@openzeppelin/contracts/access/AccessControl.sol";

bytes32 public constant ISSUER_ROLE = keccak256("ISSUER_ROLE");
bytes32 public constant REVOKER_ROLE = keccak256("REVOKER_ROLE");
bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
```

## What Goes On-Chain

**Store only:**
- `bytes32 credentialHash` — SHA-256 of signed VC JSON
- `address issuer` — institution wallet address
- `uint256 timestamp` — when anchored

**NEVER store:**
- Names, emails, grades
- Program details
- DIDs (in credential data)
- Any PII

## Events

Always emit events for state changes:

```solidity
event CredentialAnchored(
    bytes32 indexed credentialHash,
    address indexed issuer,
    uint256 issuedAt
);

event CredentialRevoked(
    bytes32 indexed credentialHash,
    address indexed revoker,
    uint256 revokedAt,
    string reason
);
```

## Reentrancy Protection

Use OpenZeppelin ReentrancyGuard for state-changing functions:

```solidity
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract MyContract is ReentrancyGuard {
    function sensitiveFunction() external nonReentrant {
        // Implementation
    }
}
```

## Gas Optimization

- Use `calldata` for read-only function parameters
- Use `mapping` instead of `array` for lookups
- Batch events, not storage writes
- Use custom errors (Solidity 0.8.4+):

```solidity
error AlreadyAnchored(bytes32 hash);
error AlreadyRevoked(bytes32 hash);
error ZeroAddress();
```

## Testing

### Test Structure

```typescript
import { ethers } from 'hardhat';
import { expect } from 'chai';

describe('CredentialRegistry', () => {
  let contract: CredentialRegistry;
  let owner: SignerWithAddress;
  let issuer: SignerWithAddress;

  beforeEach(async () => {
    [owner, issuer] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory('CredentialRegistry');
    contract = await Factory.deploy(owner.address);
  });

  describe('anchorCredential', () => {
    it('should anchor a new credential', async () => {
      const hash = ethers.keccak256(ethers.toUtf8Bytes('test'));
      await contract.anchorCredential(hash);
      
      const [issuer, issuedAt, exists] = await contract.getCredential(hash);
      expect(exists).to.be.true;
    });
  });
});
```

### Coverage Target

- 100% coverage on core functions
- Test: anchor → verify → revoke → re-verify cycle

## Deployment

### Hardhat Deployment Script

```typescript
import { ethers } from 'hardhat';

async function main() {
  const [deployer] = await ethers.getSigners();
  
  const CredentialRegistry = await ethers.getContractFactory('CredentialRegistry');
  const credentialRegistry = await CredentialRegistry.deploy(deployer.address);
  
  console.log('CredentialRegistry deployed to:', await credentialRegistry.getAddress());
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

### Environment Variables

```bash
POLYGON_RPC_URL=
POLYGON_PRIVATE_KEY=
CREDENTIAL_REGISTRY_ADDRESS=
REVOCATION_REGISTRY_ADDRESS=
```
