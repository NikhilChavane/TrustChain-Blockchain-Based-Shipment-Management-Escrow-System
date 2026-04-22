import { Contract, Interface, parseEther } from "ethers";
import { CONTRACT_ADDRESS } from "../config.js";
import { TRUSTCHAIN_ESCROW_ABI } from "../contracts/TrustChainEscrow.js";

export function getEscrowContract(signerOrProvider) {
  if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000") {
    throw new Error("Set VITE_CONTRACT_ADDRESS in frontend/.env after deploying the contract");
  }
  return new Contract(CONTRACT_ADDRESS, TRUSTCHAIN_ESCROW_ABI, signerOrProvider);
}

export async function createOrderOnChain(signer, { name, description, priceEth }) {
  const contract = getEscrowContract(signer);
  const priceWei = parseEther(priceEth);
  const tx = await contract.createOrder(name, description, priceWei);
  const receipt = await tx.wait();

  // Avoid calling orderCounter() after createOrder — some deployments/ABIs
  // may differ and cause "could not decode result data". Event logs are stable.
  const iface = new Interface(TRUSTCHAIN_ESCROW_ABI);
  let orderId = null;

  for (const log of receipt.logs) {
    try {
      const parsed = iface.parseLog({ topics: log.topics, data: log.data });
      if (parsed?.name === "OrderCreated") {
        orderId = parsed.args.orderId?.toString?.() ?? parsed.args[0]?.toString?.() ?? null;
        break;
      }
    } catch {
      // ignore non-matching logs
    }
  }

  if (!orderId) {
    // Best-effort fallback: if the event isn't found, attempt orderCounter().
    // If it fails, throw a helpful error.
    const counter = await contract.orderCounter();
    orderId = counter.toString();
  }

  return { txHash: receipt.hash, orderId, priceWei: priceWei.toString() };
}

export async function depositOnChain(signer, blockchainOrderId, priceWeiStr) {
  const contract = getEscrowContract(signer);
  const id = BigInt(blockchainOrderId);
  const tx = await contract.deposit(id, { value: BigInt(priceWeiStr) });
  const receipt = await tx.wait();
  return { txHash: receipt.hash };
}

export async function markShippedOnChain(signer, blockchainOrderId) {
  const contract = getEscrowContract(signer);
  const tx = await contract.markShipped(BigInt(blockchainOrderId));
  const receipt = await tx.wait();
  return { txHash: receipt.hash };
}

export async function confirmDeliveryOnChain(signer, blockchainOrderId) {
  const contract = getEscrowContract(signer);
  const tx = await contract.confirmDelivery(BigInt(blockchainOrderId));
  const receipt = await tx.wait();
  return { txHash: receipt.hash };
}

export async function readOrderOnChain(provider, blockchainOrderId) {
  const contract = getEscrowContract(provider);
  const o = await contract.orders(BigInt(blockchainOrderId));
  return {
    seller: o.seller,
    buyer: o.buyer,
    name: o.name,
    description: o.description,
    priceWei: o.priceWei.toString(),
    status: Number(o.status),
  };
}
