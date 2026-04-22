/** @type {string} */
export const API_BASE = import.meta.env.VITE_API_BASE || "";

/** Deployed TrustChainEscrow address — set after Remix deploy */
export const CONTRACT_ADDRESS =
  import.meta.env.VITE_CONTRACT_ADDRESS || "0x0000000000000000000000000000000000000000";

/** Ganache default is often 1337; set VITE_CHAIN_ID to match your network */
export const EXPECTED_CHAIN_ID = BigInt(import.meta.env.VITE_CHAIN_ID || "1337");

export const GANACHE_RPC_URL = import.meta.env.VITE_GANACHE_RPC_URL || "http://127.0.0.1:7545";
