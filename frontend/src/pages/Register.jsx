import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("BUYER");
  const [walletAddress, setWalletAddress] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr("");
    setSubmitting(true);
    try {
      await register({
        email,
        password,
        role,
        walletAddress: walletAddress.trim() || undefined,
      });
      navigate("/dashboard");
    } catch (e2) {
      setErr(e2.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold text-slate-900">Create account</h1>
      <p className="mt-1 text-slate-600 text-sm">
        Choose your role once — it cannot be changed later. Link your wallet for on-chain actions.
      </p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-trust-500 focus:border-trust-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Password (min 8 characters)</label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:ring-2 focus:ring-trust-500 focus:border-trust-500"
          />
        </div>
        <div>
          <span className="block text-sm font-medium text-slate-700 mb-2">Role (immutable)</span>
          <div className="flex gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="role"
                checked={role === "BUYER"}
                onChange={() => setRole("BUYER")}
              />
              <span className="text-sm">Buyer</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="role"
                checked={role === "SELLER"}
                onChange={() => setRole("SELLER")}
              />
              <span className="text-sm">Seller</span>
            </label>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700">Wallet address (optional)</label>
          <input
            type="text"
            placeholder="0x…"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:ring-2 focus:ring-trust-500 focus:border-trust-500"
          />
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-trust-600 text-white py-2.5 font-medium hover:bg-trust-700 disabled:opacity-60"
        >
          {submitting ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-sm text-slate-600">
        Already have an account?{" "}
        <Link to="/login" className="text-trust-700 font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
