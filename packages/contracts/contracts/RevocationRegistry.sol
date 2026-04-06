// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title RevocationRegistry
 * @notice Manages revocation status for anchored academic credentials
 * @dev Only accounts with REVOKER_ROLE can revoke credentials
 */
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
        require(admin != address(0), "RevocationRegistry: admin is zero address");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(REVOKER_ROLE, admin);
    }

    /**
     * @notice Revoke a credential
     * @param credentialHash SHA-256 hash of the credential
     * @param reason Reason for revocation
     */
    function revokeCredential(bytes32 credentialHash, string calldata reason)
        external onlyRole(REVOKER_ROLE)
    {
        require(!_revocations[credentialHash].revoked, "RevocationRegistry: already revoked");
        require(bytes(reason).length > 0, "RevocationRegistry: reason is empty");
        _revocations[credentialHash] = RevocationRecord(true, block.timestamp, reason);
        emit CredentialRevoked(credentialHash, msg.sender, block.timestamp, reason);
    }

    /**
     * @notice Check if a credential is revoked
     * @param credentialHash SHA-256 hash of the credential
     * @return revoked Whether the credential is revoked
     * @return revokedAt Timestamp of revocation (0 if not revoked)
     * @return reason Reason for revocation (empty if not revoked)
     */
    function isRevoked(bytes32 credentialHash)
        external view returns (bool revoked, uint256 revokedAt, string memory reason)
    {
        RevocationRecord memory r = _revocations[credentialHash];
        return (r.revoked, r.revokedAt, r.reason);
    }
}
