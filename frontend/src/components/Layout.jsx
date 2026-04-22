import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useWeb3 } from "../context/Web3Context.jsx";

function shortAddr(a) {
  if (!a) return "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export default function Layout({ children }) {
  const { user, logout, isAuthenticated } = useAuth();
  const { account, connect, wrongNetwork, switchToGanache } = useWeb3();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 font-semibold text-trust-800 text-lg">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-trust-600 text-white text-sm font-bold">
              TC
            </span>
            TrustChain
          </Link>
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            {isAuthenticated && (
              <>
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg ${isActive ? "bg-trust-100 text-trust-900 font-medium" : "text-slate-600 hover:bg-slate-100"}`
                  }
                >
                  Dashboard
                </NavLink>
                {user?.role === "SELLER" && (
                  <>
                    <NavLink
                      to="/seller/create"
                      className={({ isActive }) =>
                        `px-3 py-1.5 rounded-lg ${isActive ? "bg-trust-100 text-trust-900 font-medium" : "text-slate-600 hover:bg-slate-100"}`
                      }
                    >
                      Create product
                    </NavLink>
                    <NavLink
                      to="/seller/orders"
                      className={({ isActive }) =>
                        `px-3 py-1.5 rounded-lg ${isActive ? "bg-trust-100 text-trust-900 font-medium" : "text-slate-600 hover:bg-slate-100"}`
                      }
                    >
                      My orders
                    </NavLink>
                  </>
                )}
                {user?.role === "BUYER" && (
                  <NavLink
                    to="/buyer/shop"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg ${isActive ? "bg-trust-100 text-trust-900 font-medium" : "text-slate-600 hover:bg-slate-100"}`
                    }
                  >
                    Browse
                  </NavLink>
                )}
              </>
            )}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            {wrongNetwork && (
              <button
                type="button"
                onClick={() => switchToGanache()}
                className="text-xs font-medium px-2 py-1 rounded-md bg-amber-100 text-amber-900 border border-amber-200"
              >
                Wrong network — switch to Ganache
              </button>
            )}
            {account ? (
              <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-1 rounded">
                {shortAddr(account)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => connect()}
                className="text-sm font-medium px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800"
              >
                Connect MetaMask
              </button>
            )}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="text-sm text-slate-600 hover:text-slate-900"
              >
                Log out
              </button>
            ) : (
              <Link to="/login" className="text-sm font-medium text-trust-700 hover:text-trust-900">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">{children}</main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        TrustChain — escrow-backed marketplace. Use Ganache + MetaMask for local development.
      </footer>
    </div>
  );
}
