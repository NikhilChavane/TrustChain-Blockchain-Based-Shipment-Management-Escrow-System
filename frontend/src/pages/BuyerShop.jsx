import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWeb3 } from "../context/Web3Context.jsx";
import { ordersApi } from "../services/api.js";
import { depositOnChain, confirmDeliveryOnChain } from "../services/contract.js";
import { formatEther } from "ethers";

export default function BuyerShop() {
  const { wrongNetwork, switchToGanache, getSigner, connect, account } = useWeb3();
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [limit] = useState(10);
  const [offset, setOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  function deriveFlags(order) {
    const statuses = new Set((order.trackingEvents || []).map((e) => e.status));
    return {
      delivered: statuses.has("DELIVERY_CONFIRMED"),
      shipped: statuses.has("SHIPPED"),
      funded: statuses.has("PAYMENT_DEPOSITED"),
    };
  }

  async function load({ reset = false } = {}) {
    setLoading(true);
    try {
      const nextOffset = reset ? 0 : offset;
      const res = await ordersApi.browse({ limit, offset: nextOffset, search: activeSearch });
      const incoming = res.orders || [];
      setOrders((prev) => (reset ? incoming : [...prev, ...incoming]));
      setTotal(res.total || incoming.length);
      setOffset(nextOffset + incoming.length);
      setErr("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load({ reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSearchSubmit(e) {
    e.preventDefault();
    setActiveSearch(search);
    setOffset(0);
    await load({ reset: true });
  }

  async function purchase(order) {
    setErr("");
    if (wrongNetwork) {
      setErr("Switch MetaMask to Ganache");
      return;
    }
    if (!account) await connect();
    try {
      const signer = await getSigner();
      const { txHash } = await depositOnChain(signer, order.blockchainOrderId, order.priceWei);
      const { order: updated } = await ordersApi.notifyDeposit(order.id, txHash);
      setOrders((prev) => prev.map((x) => (x.id === order.id ? updated : x)));
    } catch (e) {
      setErr(e?.shortMessage || e?.message || "Deposit failed");
    }
  }

  async function confirm(order) {
    setErr("");
    if (wrongNetwork) {
      setErr("Switch MetaMask to Ganache");
      return;
    }
    try {
      const signer = await getSigner();
      const { txHash } = await confirmDeliveryOnChain(signer, order.blockchainOrderId);
      const { order: updated } = await ordersApi.notifyDelivered(order.id, txHash);
      setOrders((prev) => prev.map((x) => (x.id === order.id ? updated : x)));
    } catch (e) {
      setErr(e?.shortMessage || e?.message || "Confirm failed");
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading products…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Browse products</h1>
        {wrongNetwork && (
          <button
            type="button"
            onClick={() => switchToGanache()}
            className="text-sm font-medium text-amber-800 bg-amber-100 px-3 py-1 rounded-lg"
          >
            Switch network
          </button>
        )}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}

      <form onSubmit={onSearchSubmit} className="flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or description"
          className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-trust-600 text-white text-sm px-4 py-2 font-medium hover:bg-trust-700"
        >
          Search
        </button>
      </form>

      <ul className="grid gap-4 md:grid-cols-2">
        {orders.map((o) => (
          <li key={o.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
            <h2 className="font-semibold text-slate-900">{o.name}</h2>
            <p className="text-xs text-slate-500 mt-1 font-mono">Seller: {o.seller?.email}</p>
            <p className="text-sm text-slate-600 mt-3 flex-1 whitespace-pre-wrap line-clamp-4">{o.description}</p>
            <p className="mt-3 text-sm font-mono text-trust-800">
              {formatEther(o.priceWei)} ETH
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(() => {
                const f = deriveFlags(o);
                if (f.delivered) {
                  return (
                    <span className="text-xs px-2 py-1 rounded-full bg-trust-50 text-trust-800 border border-trust-200">
                      Delivered (closed)
                    </span>
                  );
                }

                // Seller ships after buyer deposit; buyer confirms after shipped.
                const showDeposit = !f.funded;
                const showConfirm = f.shipped && !f.delivered;

                return (
                  <>
                    {showDeposit && (
                      <button
                        type="button"
                        onClick={() => purchase(o)}
                        className="rounded-lg bg-trust-600 text-white text-sm px-3 py-2 font-medium hover:bg-trust-700"
                      >
                        Deposit (escrow)
                      </button>
                    )}
                    {showConfirm && (
                      <button
                        type="button"
                        onClick={() => confirm(o)}
                        className="rounded-lg border border-slate-300 text-sm px-3 py-2 font-medium hover:bg-slate-50"
                      >
                        Confirm delivery
                      </button>
                    )}
                  </>
                );
              })()}
              <Link
                to={`/tracking/${o.id}`}
                className="rounded-lg text-sm px-3 py-2 font-medium text-trust-700 hover:underline"
              >
                Tracking
              </Link>
            </div>
          </li>
        ))}
      </ul>

      {orders.length === 0 && (
        <p className="text-slate-600">No listings yet. Ask a seller to create a product.</p>
      )}

      {orders.length > 0 && orders.length < total && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => load({ reset: false })}
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            Show more ({orders.length}/{total})
          </button>
        </div>
      )}
    </div>
  );
}
