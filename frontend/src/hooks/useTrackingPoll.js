import { useEffect, useState } from "react";
import { trackingApi } from "../services/api.js";

export function useTrackingPoll(orderId, intervalMs = 5000) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    async function load() {
      try {
        const res = await trackingApi.get(orderId);
        if (!cancelled) {
          setData(res);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    }

    load();
    const id = setInterval(load, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [orderId, intervalMs]);

  return { data, error, refresh: () => orderId && trackingApi.get(orderId).then(setData) };
}
