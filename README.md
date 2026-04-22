# TrustChain

Escrow-based secure transaction and shipment tracking: **React + Tailwind** frontend, **Node + Express + Prisma + PostgreSQL** API, **Solidity** escrow on **Ganache** via **MetaMask** and **ethers.js**.

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- [Ganache](https://trufflesuite.com/ganache/) (or Ganache CLI) — note the **chain ID** and **RPC URL** (often `7545` and chain id `1337` or `5777`).
- MetaMask browser extension
- Remix IDE (for compiling & deploying the contract)

## 1. Database

Create a database and set `DATABASE_URL` in `backend/.env` (copy from `backend/.env.example`).

```bash
cd backend
copy .env.example .env
# Edit DATABASE_URL and JWT_SECRET
npx prisma db push
```

## 2. Smart contract (Remix + Ganache + MetaMask)

1. Start Ganache and import an account into MetaMask using the seed phrase.
2. In MetaMask, add a custom network: RPC from Ganache, chain ID matching Ganache (set `VITE_CHAIN_ID` to the same value).
3. Open `contracts/TrustChainEscrow.sol` in [Remix](https://remix.ethereum.org), compile, deploy **Injected Provider — MetaMask** to Ganache.
4. Copy the deployed contract address.

## 3. Backend

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run dev
```

API: `http://localhost:4000` (health: `GET /health`).

## 4. Frontend

```bash
cd frontend
copy .env.example .env
# Set VITE_CONTRACT_ADDRESS to your deployed contract
# Set VITE_CHAIN_ID to Ganache's chain id
npm install
npm run dev
```

App: `http://localhost:5173` (proxies `/api` to the backend in dev).

## Escrow flow

1. Register as **Seller** or **Buyer** (role cannot change).
2. **Seller**: connect MetaMask → **Create product** (on-chain `createOrder`, then API registers metadata + tracking).
3. **Buyer**: **Browse** → **Deposit** (`deposit` with exact wei) → notify API.
4. **Seller**: **Mark shipped** (`markShipped`).
5. **Buyer**: **Confirm delivery** (`confirmDelivery`) → funds release to seller; API logs final tracking step.

Use **Tracking** links for the timeline (UI polls the API).

## Project layout

| Path | Purpose |
|------|---------|
| `contracts/` | Solidity + ABI artifact reference |
| `backend/` | Express, JWT, Prisma, REST API |
| `frontend/` | Vite React, Tailwind, ethers.js |

## Security notes

- Set a strong `JWT_SECRET` in production.
- Escrow logic and access control are enforced on-chain; the API syncs state for UX after confirmed transactions.
