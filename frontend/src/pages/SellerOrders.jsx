import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWeb3 } from "../context/Web3Context.jsx";
import { ordersApi } from "../services/api.js";
import { markShippedOnChain } from "../services/contract.js";
import TrackingTimeline from "../components/TrackingTimeline.jsx";

export default function SellerOrders() {
  const { wrongNetwork, switchToGanache, getSigner } = useWeb3();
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
      const res = await ordersApi.mine({ limit, offset: nextOffset, search: activeSearch });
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
    // Initial load
    load({ reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSearchSubmit(e) {
    e.preventDefault();
    setActiveSearch(search);
    setOffset(0);
    await load({ reset: true });
  }

  async function ship(order) {
    if (wrongNetwork) {
      setErr("Switch to Ganache network");
      return;
    }
    setErr("");
    try {
      const signer = await getSigner();
      const { txHash } = await markShippedOnChain(signer, order.blockchainOrderId);
      const { order: updated } = await ordersApi.notifyShipped(order.id, txHash);
      setOrders((prev) => prev.map((x) => (x.id === order.id ? updated : x)));
    } catch (e) {
      setErr(e?.shortMessage || e?.message || "Could not mark shipped");
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading orders…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">My orders</h1>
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

      {orders.length === 0 ? (
        <p className="text-slate-600">
          No orders yet.{" "}
          <Link to="/seller/create" className="text-trust-700 font-medium hover:underline">
            Create a product
          </Link>
        </p>
      ) : (
        <ul className="space-y-8">
          {orders.map((o) => (
            <li key={o.id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-lg text-slate-900">{o.name}</h2>
                  <p className="text-xs text-slate-500 mt-1 font-mono">Chain order #{o.blockchainOrderId}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {deriveFlags(o).delivered ? (
                    <span className="text-xs px-2 py-1 rounded-full bg-trust-50 text-trust-800 border border-trust-200">
                      Delivered (closed)
                    </span>
                  ) : null}
                  <Link
                    to={`/tracking/${o.id}`}
                    className="text-sm font-medium text-trust-700 hover:underline"
                  >
                    Tracking
                  </Link>
                  {(() => {
                    const f = deriveFlags(o);
                    const showShip = f.funded && !f.shipped && !f.delivered;
                    if (!showShip) return null;
                    return (
                      <button
                        type="button"
                        onClick={() => ship(o)}
                        className="text-sm rounded-lg bg-slate-900 text-white px-3 py-1.5 hover:bg-slate-800"
                      >
                        Mark shipped (on-chain)
                      </button>
                    );
                  })()}
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-3 whitespace-pre-wrap">{o.description}</p>
              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-sm font-medium text-slate-700 mb-3">Tracking</p>
                <TrackingTimeline events={o.trackingEvents || []} />
              </div>
            </li>
          ))}
        </ul>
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
