import { expect } from "chai";
import { ethers } from "hardhat";
import { CredentialRegistry } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("CredentialRegistry", function () {
  let credentialRegistry: CredentialRegistry;
  let admin: SignerWithAddress;
  let issuer: SignerWithAddress;
  let stranger: SignerWithAddress;

  const CREDENTIAL_HASH = ethers.keccak256(ethers.toUtf8Bytes("test-credential"));

  beforeEach(async function () {
    [admin, issuer, stranger] = await ethers.getSigners();

    const CredentialRegistryFactory = await ethers.getContractFactory("CredentialRegistry");
    credentialRegistry = await CredentialRegistryFactory.deploy(admin.address);
    await credentialRegistry.waitForDeployment();

    await credentialRegistry.connect(admin).grantRole(await credentialRegistry.ISSUER_ROLE(), issuer.address);
  });

  describe("Deployment", function () {
    it("should set the admin as DEFAULT_ADMIN_ROLE", async function () {
      const DEFAULT_ADMIN_ROLE = await credentialRegistry.DEFAULT_ADMIN_ROLE();
      expect(await credentialRegistry.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.be.true;
    });

    it("should set the admin as ISSUER_ROLE", async function () {
      const ISSUER_ROLE = await credentialRegistry.ISSUER_ROLE();
      expect(await credentialRegistry.hasRole(ISSUER_ROLE, admin.address)).to.be.true;
    });

    it("should reject zero address for admin", async function () {
      const CredentialRegistryFactory = await ethers.getContractFactory("CredentialRegistry");
      await expect(CredentialRegistryFactory.deploy(ethers.ZeroAddress)).to.be.revertedWith(
        "CredentialRegistry: admin is zero address"
      );
    });
  });

  describe("anchorCredential", function () {
    it("should anchor a credential successfully", async function () {
      const tx = await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);
      const receipt = await tx.wait();

      const [, , exists] = await credentialRegistry.getCredential(CREDENTIAL_HASH);
      expect(exists).to.be.true;
    });

    it("should emit CredentialAnchored event", async function () {
      const tx = await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);
      const receipt = await tx.wait();

      const event = receipt?.logs.find(
        (log: any) => log.fragment && log.fragment.name === "CredentialAnchored"
      );
      expect(event).to.not.be.undefined;
    });

    it("should store correct issuer and timestamp", async function () {
      const blockNumBefore = await ethers.provider.getBlockNumber();
      const blockBefore = await ethers.provider.getBlock(blockNumBefore);
      const timestampBefore = blockBefore!.timestamp;

      await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);

      const [issuerAddr, issuedAt] = await credentialRegistry.getCredential(CREDENTIAL_HASH);
      expect(issuerAddr).to.equal(issuer.address);
      expect(issuedAt).to.be.gte(timestampBefore);
    });

    it("should allow admin to anchor credentials", async function () {
      await credentialRegistry.connect(admin).anchorCredential(CREDENTIAL_HASH);
      const [, , exists] = await credentialRegistry.getCredential(CREDENTIAL_HASH);
      expect(exists).to.be.true;
    });

    it("should reject anchoring by non-issuer", async function () {
      await expect(
        credentialRegistry.connect(stranger).anchorCredential(CREDENTIAL_HASH)
      ).to.be.reverted;
    });

    it("should reject double anchoring of same credential", async function () {
      await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);
      await expect(
        credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH)
      ).to.be.revertedWith("CredentialRegistry: already anchored");
    });

    it("should allow anchoring different credentials", async function () {
      const hash1 = ethers.keccak256(ethers.toUtf8Bytes("credential-1"));
      const hash2 = ethers.keccak256(ethers.toUtf8Bytes("credential-2"));

      await credentialRegistry.connect(issuer).anchorCredential(hash1);
      await credentialRegistry.connect(issuer).anchorCredential(hash2);

      const [, , exists1] = await credentialRegistry.getCredential(hash1);
      const [, , exists2] = await credentialRegistry.getCredential(hash2);
      expect(exists1).to.be.true;
      expect(exists2).to.be.true;
    });
  });

  describe("getCredential", function () {
    it("should return false for non-existent credential", async function () {
      const [issuerAddr, issuedAt, exists] = await credentialRegistry.getCredential(CREDENTIAL_HASH);
      expect(issuerAddr).to.equal(ethers.ZeroAddress);
      expect(issuedAt).to.equal(0);
      expect(exists).to.be.false;
    });

    it("should return correct data for anchored credential", async function () {
      await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);
      const [issuerAddr, issuedAt, exists] = await credentialRegistry.getCredential(CREDENTIAL_HASH);
      expect(issuerAddr).to.equal(issuer.address);
      expect(issuedAt).to.be.gt(0);
      expect(exists).to.be.true;
    });
  });

  describe("isAnchored", function () {
    it("should return false for non-existent credential", async function () {
      expect(await credentialRegistry.isAnchored(CREDENTIAL_HASH)).to.be.false;
    });

    it("should return true for anchored credential", async function () {
      await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);
      expect(await credentialRegistry.isAnchored(CREDENTIAL_HASH)).to.be.true;
    });
  });

  describe("Role management", function () {
    it("should allow admin to grant and revoke ISSUER_ROLE", async function () {
      const ISSUER_ROLE = await credentialRegistry.ISSUER_ROLE();

      await credentialRegistry.connect(admin).revokeRole(ISSUER_ROLE, issuer.address);
      await expect(
        credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH)
      ).to.be.reverted;

      await credentialRegistry.connect(admin).grantRole(ISSUER_ROLE, issuer.address);
      await credentialRegistry.connect(issuer).anchorCredential(CREDENTIAL_HASH);
      const [, , exists] = await credentialRegistry.getCredential(CREDENTIAL_HASH);
      expect(exists).to.be.true;
    });

    it("should not allow non-admin to grant roles", async function () {
      const ISSUER_ROLE = await credentialRegistry.ISSUER_ROLE();
      await expect(
        credentialRegistry.connect(issuer).grantRole(ISSUER_ROLE, stranger.address)
      ).to.be.reverted;
    });
  });
});
