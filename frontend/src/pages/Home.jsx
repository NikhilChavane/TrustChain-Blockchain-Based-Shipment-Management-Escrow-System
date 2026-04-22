import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-trust-600 to-teal-800 text-white p-10 shadow-xl">
        <p className="text-trust-100 text-sm font-medium uppercase tracking-wider">Decentralized escrow</p>
        <h1 className="mt-2 text-3xl md:text-4xl font-bold max-w-2xl">
          TrustChain: secure transactions &amp; shipment tracking
        </h1>
        <p className="mt-4 text-trust-50 max-w-xl leading-relaxed">
          Buyers and sellers interact with strict role separation. Funds stay in an on-chain escrow until delivery is
          confirmed. Tracking mirrors your order lifecycle with a clear timeline.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-lg bg-white text-trust-800 px-5 py-2.5 font-semibold shadow hover:bg-trust-50"
            >
              Open dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                className="inline-flex items-center rounded-lg bg-white text-trust-800 px-5 py-2.5 font-semibold shadow hover:bg-trust-50"
              >
                Get started
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center rounded-lg border border-white/40 text-white px-5 py-2.5 font-medium hover:bg-white/10"
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>

      <div className="grid md:grid-cols-3 gap-6">
        {[
          {
            title: "Escrow",
            body: "ETH is locked in the smart contract until the buyer confirms delivery.",
          },
          {
            title: "Roles",
            body: "Immutable Buyer or Seller role enforced by JWT APIs and contract checks.",
          },
          {
            title: "Tracking",
            body: "Timeline from order creation through payment, shipping, and delivery.",
          },
        ].map((c) => (
          <div key={c.title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-semibold text-trust-800">{c.title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{c.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
