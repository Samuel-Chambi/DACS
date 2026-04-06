import { expect } from "chai";
import { ethers } from "hardhat";
import { RevocationRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("RevocationRegistry", function () {
  let revocationRegistry: RevocationRegistry;
  let admin: SignerWithAddress;
  let revoker: SignerWithAddress;
  let stranger: SignerWithAddress;

  const CREDENTIAL_HASH = ethers.keccak256(ethers.toUtf8Bytes("test-credential"));
  const REVOCATION_REASON = "Academic misconduct";

  beforeEach(async function () {
    [admin, revoker, stranger] = await ethers.getSigners();

    const RevocationRegistryFactory = await ethers.getContractFactory("RevocationRegistry");
    revocationRegistry = await RevocationRegistryFactory.deploy(admin.address);
    await revocationRegistry.waitForDeployment();

    await revocationRegistry.connect(admin).grantRole(await revocationRegistry.REVOKER_ROLE(), revoker.address);
  });

  describe("Deployment", function () {
    it("should set the admin as DEFAULT_ADMIN_ROLE", async function () {
      const DEFAULT_ADMIN_ROLE = await revocationRegistry.DEFAULT_ADMIN_ROLE();
      expect(await revocationRegistry.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("should set the admin as REVOKER_ROLE", async function () {
      const REVOKER_ROLE = await revocationRegistry.REVOKER_ROLE();
      expect(await revocationRegistry.hasRole(REVOKER_ROLE, admin.address)).to.be.true;
    });

    it("should reject zero address for admin", async function () {
      const RevocationRegistryFactory = await ethers.getContractFactory("RevocationRegistry");
      await expect(RevocationRegistryFactory.deploy(ethers.ZeroAddress)).to.be.revertedWith(
        "RevocationRegistry: admin is zero address"
      );
    });
  });

  describe("revokeCredential", function () {
    it("should revoke a credential successfully", async function () {
      await revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON);

      const [revoked, revokedAt, reason] = await revocationRegistry.isRevoked(CREDENTIAL_HASH);
      expect(revoked).to.be.true;
      expect(revokedAt).to.be.gt(0);
      expect(reason).to.equal(REVOCATION_REASON);
    });

    it("should emit CredentialRevoked event", async function () {
      const tx = await revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON);
      const receipt = await tx.wait();

      const event = receipt?.logs.find(
        (log: any) => log.fragment && log.fragment.name === "CredentialRevoked"
      );
      expect(event).to.not.be.undefined;
    });

    it("should store correct revoker and timestamp", async function () {
      const blockNumBefore = await ethers.provider.getBlockNumber();
      const blockBefore = await ethers.provider.getBlock(blockNumBefore);
      const timestampBefore = blockBefore!.timestamp;

      await revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON);

      const [, revokedAt] = await revocationRegistry.isRevoked(CREDENTIAL_HASH);
      expect(revokedAt).to.be.gte(timestampBefore);
    });

    it("should allow admin to revoke credentials", async function () {
      await revocationRegistry.connect(admin).revokeCredential(CREDENTIAL_HASH, "Admin revocation");
      const [revoked] = await revocationRegistry.isRevoked(CREDENTIAL_HASH);
      expect(revoked).to.be.true;
    });

    it("should reject revocation by non-revoker", async function () {
      await expect(
        revocationRegistry.connect(stranger).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON)
      ).to.be.reverted;
    });

    it("should reject double revocation of same credential", async function () {
      await revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON);
      await expect(
        revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, "Another reason")
      ).to.be.revertedWith("RevocationRegistry: already revoked");
    });

    it("should reject revocation with empty reason", async function () {
      await expect(
        revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, "")
      ).to.be.revertedWith("RevocationRegistry: reason is empty");
    });

    it("should allow revoking different credentials", async function () {
      const hash1 = ethers.keccak256(ethers.toUtf8Bytes("credential-1"));
      const hash2 = ethers.keccak256(ethers.toUtf8Bytes("credential-2"));

      await revocationRegistry.connect(revoker).revokeCredential(hash1, "Reason 1");
      await revocationRegistry.connect(revoker).revokeCredential(hash2, "Reason 2");

      const [revoked1, , reason1] = await revocationRegistry.isRevoked(hash1);
      const [revoked2, , reason2] = await revocationRegistry.isRevoked(hash2);
      expect(revoked1).to.be.true;
      expect(reason1).to.equal("Reason 1");
      expect(revoked2).to.be.true;
      expect(reason2).to.equal("Reason 2");
    });
  });

  describe("isRevoked", function () {
    it("should return false for non-revoked credential", async function () {
      const [revoked, revokedAt, reason] = await revocationRegistry.isRevoked(CREDENTIAL_HASH);
      expect(revoked).to.be.false;
      expect(revokedAt).to.equal(0);
      expect(reason).to.equal("");
    });

    it("should return correct data for revoked credential", async function () {
      await revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON);
      const [revoked, revokedAt, reason] = await revocationRegistry.isRevoked(CREDENTIAL_HASH);
      expect(revoked).to.be.true;
      expect(revokedAt).to.be.gt(0);
      expect(reason).to.equal(REVOCATION_REASON);
    });
  });

  describe("Role management", function () {
    it("should allow admin to grant and revoke REVOKER_ROLE", async function () {
      const REVOKER_ROLE = await revocationRegistry.REVOKER_ROLE();

      await revocationRegistry.connect(admin).revokeRole(REVOKER_ROLE, revoker.address);
      await expect(
        revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON)
      ).to.be.reverted;

      await revocationRegistry.connect(admin).grantRole(REVOKER_ROLE, revoker.address);
      await revocationRegistry.connect(revoker).revokeCredential(CREDENTIAL_HASH, REVOCATION_REASON);
      const [revoked] = await revocationRegistry.isRevoked(CREDENTIAL_HASH);
      expect(revoked).to.be.true;
    });

    it("should not allow non-admin to grant roles", async function () {
      const REVOKER_ROLE = await revocationRegistry.REVOKER_ROLE();
      await expect(
        revocationRegistry.connect(revoker).grantRole(REVOKER_ROLE, stranger.address)
      ).to.be.reverted;
    });
  });
});
