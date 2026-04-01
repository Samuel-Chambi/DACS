# DACS Monorepo Overview

This folder is the monorepo layout for the Decentralized Academic Credentialing System (DACS) project.

Folder structure:
- apps/issuer: Credential issuance dashboard and batch processor
- apps/wallet: Student wallet and claim/sharing UX
- apps/verification: Public verification portal and API
- contracts/: Smart contracts for issuance, revocation and anchoring
- packages/: Shared libraries (crypto, VC/DID models, utils)
- infra/: Deployment, CI/CD, observability and infrastructure-as-code
- docs/: Roadmaps, guidelines, architecture decisions

Getting started:
- Ensure you have Node.js installed (14.x+ or 16.x+ depending on team standards)
- From the repository root: npm i
- To build all: npm run build
- To test all: npm test

Conventions:
- Use npm workspaces; each package/app has its own package.json
- Follow semantic versioning for packages
- Centralized linting and formatting via ESLint/Prettier (pre-commit hooks optional)

This repository is the single source of truth for the DACS platform.
