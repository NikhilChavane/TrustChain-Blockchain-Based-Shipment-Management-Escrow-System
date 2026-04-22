import { API_BASE } from "../config.js";

function getToken() {
  return localStorage.getItem("trustchain_token");
}

export async function apiFetch(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!res.ok) {
    const err = new Error(data.error || res.statusText || "Request failed");
    err.status = res.status;
    err.details = data.details;
    throw err;
  }
  return data;
}

export const authApi = {
  register: (body) => apiFetch("/api/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => apiFetch("/api/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me: () => apiFetch("/api/auth/me"),
  updateWallet: (walletAddress) =>
    apiFetch("/api/auth/wallet", { method: "PATCH", body: JSON.stringify({ walletAddress }) }),
};

export const ordersApi = {
  browse: ({ limit = 10, offset = 0, search = "" } = {}) => {
    const qs = new URLSearchParams();
    if (limit != null) qs.set("limit", String(limit));
    if (offset != null) qs.set("offset", String(offset));
    if (search) qs.set("search", search);
    return apiFetch(`/api/orders/browse?${qs.toString()}`);
  },
  mine: ({ limit = 10, offset = 0, search = "" } = {}) => {
    const qs = new URLSearchParams();
    if (limit != null) qs.set("limit", String(limit));
    if (offset != null) qs.set("offset", String(offset));
    if (search) qs.set("search", search);
    return apiFetch(`/api/orders/mine?${qs.toString()}`);
  },
  get: (id) => apiFetch(`/api/orders/${id}`),
  create: (body) => apiFetch("/api/orders", { method: "POST", body: JSON.stringify(body) }),
  notifyDeposit: (id, txHash) =>
    apiFetch(`/api/orders/${id}/deposit-notify`, { method: "POST", body: JSON.stringify({ txHash }) }),
  notifyShipped: (id, txHash) =>
    apiFetch(`/api/orders/${id}/shipped`, { method: "POST", body: JSON.stringify({ txHash }) }),
  notifyDelivered: (id, txHash) =>
    apiFetch(`/api/orders/${id}/delivered`, { method: "POST", body: JSON.stringify({ txHash }) }),
};

export const trackingApi = {
  get: (orderId) => apiFetch(`/api/tracking/${orderId}`),
};
