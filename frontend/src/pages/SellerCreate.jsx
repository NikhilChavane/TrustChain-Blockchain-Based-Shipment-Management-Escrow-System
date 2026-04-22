import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useWeb3 } from "../context/Web3Context.jsx";
import { CONTRACT_ADDRESS } from "../config.js";
import { ordersApi } from "../services/api.js";
import { createOrderOnChain } from "../services/contract.js";

export default function SellerCreate() {
  const { user } = useAuth();
  const { account, connect, wrongNetwork, switchToGanache, getSigner } = useWeb3();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceEth, setPriceEth] = useState("0.01");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (wrongNetwork) {
      setErr("Switch MetaMask to the Ganache network first.");
      return;
    }
    if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000") {
      setErr("Set VITE_CONTRACT_ADDRESS in frontend/.env (deployed contract address).");
      return;
    }
    let addr = account;
    if (!addr) {
      addr = await connect();
    }
    if (!addr) {
      setErr("Wallet required");
      return;
    }
    if (user?.walletAddress && user.walletAddress.toLowerCase() !== addr.toLowerCase()) {
      setErr("Connected wallet does not match your profile wallet. Update dashboard or use the matching account.");
      return;
    }
    setBusy(true);
    try {
      const signer = await getSigner();
      const { orderId, txHash, priceWei } = await createOrderOnChain(signer, { name, description, priceEth });
      await ordersApi.create({
        name,
        description,
        priceWei,
        blockchainOrderId: orderId,
        contractAddress: CONTRACT_ADDRESS,
      });
      setMsg(`Order #${orderId} created. Tx: ${txHash}`);
      setName("");
      setDescription("");
    } catch (e2) {
      setErr(e2?.shortMessage || e2?.message || "Failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-xl">
      <h1 className="text-2xl font-bold text-slate-900">Create product</h1>
      <p className="text-slate-600 text-sm mt-1">
        Creates an on-chain order from your wallet, then registers it in TrustChain for buyers and tracking.
      </p>

      {wrongNetwork && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex justify-between gap-2 flex-wrap">
          <span>Wrong network.</span>
          <button type="button" onClick={() => switchToGanache()} className="font-medium underline">
            Switch to Ganache
          </button>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Description</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Price (ETH)</label>
          <input
            required
            type="text"
            inputMode="decimal"
            value={priceEth}
            onChange={(e) => setPriceEth(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        {msg && <p className="text-sm text-green-700">{msg}</p>}
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-trust-600 text-white px-5 py-2.5 font-medium hover:bg-trust-700 disabled:opacity-60"
        >
          {busy ? "Submitting…" : "Create on-chain & register"}
        </button>
      </form>
      <p className="mt-6 text-sm">
        <Link to="/seller/orders" className="text-trust-700 font-medium hover:underline">
          View my orders
        </Link>
      </p>
    </div>
  );
}
