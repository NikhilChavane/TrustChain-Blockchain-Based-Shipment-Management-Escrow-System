import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useWeb3 } from "../context/Web3Context.jsx";

export default function Dashboard() {
  const { user, updateWallet } = useAuth();
  const { account, connect, wrongNetwork, switchToGanache } = useWeb3();

  async function syncWallet() {
    if (!account) {
      const a = await connect();
      if (a) await updateWallet(a);
    } else {
      await updateWallet(account);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-1">
          Signed in as <span className="font-medium text-slate-800">{user?.email}</span> — role:{" "}
          <span className="font-semibold text-trust-800">{user?.role}</span>
        </p>
      </div>

      {wrongNetwork && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>Connect MetaMask to the same chain ID as Ganache (see <code className="font-mono">VITE_CHAIN_ID</code>).</span>
          <button
            type="button"
            onClick={() => switchToGanache()}
            className="shrink-0 rounded-md bg-amber-200 px-3 py-1 font-medium hover:bg-amber-300"
          >
            Switch network
          </button>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Wallet</h2>
        <p className="text-sm text-slate-600 mt-1">
          Your app profile wallet:{" "}
          <span className="font-mono text-xs">{user?.walletAddress || "not set"}</span>
        </p>
        <button
          type="button"
          onClick={() => syncWallet()}
          className="mt-3 text-sm font-medium text-trust-700 hover:text-trust-900"
        >
          {account ? "Save connected address to profile" : "Connect MetaMask & save address"}
        </button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {user?.role === "SELLER" && (
          <>
            <Link
              to="/seller/create"
              className="rounded-xl border border-trust-200 bg-trust-50 p-6 hover:border-trust-300 transition"
            >
              <h3 className="font-semibold text-trust-900">Create product</h3>
              <p className="text-sm text-trust-800/80 mt-1">Deploy listing on-chain and sync metadata.</p>
            </Link>
            <Link
              to="/seller/orders"
              className="rounded-xl border border-slate-200 bg-white p-6 hover:border-trust-200 transition"
            >
              <h3 className="font-semibold text-slate-900">My orders</h3>
              <p className="text-sm text-slate-600 mt-1">Mark shipped and view tracking.</p>
            </Link>
          </>
        )}
        {user?.role === "BUYER" && (
          <Link
            to="/buyer/shop"
            className="rounded-xl border border-trust-200 bg-trust-50 p-6 hover:border-trust-300 transition sm:col-span-2"
          >
            <h3 className="font-semibold text-trust-900">Browse marketplace</h3>
            <p className="text-sm text-trust-800/80 mt-1">Deposit ETH into escrow and track delivery.</p>
          </Link>
        )}
      </div>
    </div>
  );
}
