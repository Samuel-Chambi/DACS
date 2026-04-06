// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title CredentialRegistry
 * @notice Stores tamper-proof anchors for academic credentials on Polygon
 * @dev Only accounts with ISSUER_ROLE can anchor credentials
 */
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
        require(admin != address(0), "CredentialRegistry: admin is zero address");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ISSUER_ROLE, admin);
    }

    /**
     * @notice Anchor a credential hash on-chain
     * @param credentialHash SHA-256 hash of the signed W3C VC JSON
     */
    function anchorCredential(bytes32 credentialHash) external onlyRole(ISSUER_ROLE) {
        require(!_credentials[credentialHash].exists, "CredentialRegistry: already anchored");
        _credentials[credentialHash] = CredentialAnchor(msg.sender, block.timestamp, true);
        emit CredentialAnchored(credentialHash, msg.sender, block.timestamp);
    }

    /**
     * @notice Get credential anchor metadata
     * @param credentialHash SHA-256 hash of the credential
     * @return issuer Address that anchored the credential
     * @return issuedAt Timestamp of anchoring
     * @return exists Whether the credential is anchored
     */
    function getCredential(bytes32 credentialHash)
        external view returns (address issuer, uint256 issuedAt, bool exists)
    {
        CredentialAnchor memory anchor = _credentials[credentialHash];
        return (anchor.issuer, anchor.issuedAt, anchor.exists);
    }

    /**
     * @notice Check if a credential is anchored
     * @param credentialHash SHA-256 hash of the credential
     * @return True if the credential is anchored
     */
    function isAnchored(bytes32 credentialHash) external view returns (bool) {
        return _credentials[credentialHash].exists;
    }
}
