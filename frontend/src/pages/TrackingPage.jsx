import { useParams } from "react-router-dom";
import { useTrackingPoll } from "../hooks/useTrackingPoll.js";
import TrackingTimeline from "../components/TrackingTimeline.jsx";

export default function TrackingPage() {
  const { orderId } = useParams();
  const { data, error } = useTrackingPoll(orderId, 4000);

  if (error) {
    return <p className="text-red-600 text-sm">{error}</p>;
  }

  if (!data) {
    return <p className="text-slate-500">Loading tracking…</p>;
  }

  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold text-slate-900">Shipment tracking</h1>
      <p className="text-slate-600 text-sm mt-1">
        {data.order?.name} — chain order{" "}
        <span className="font-mono text-xs">{data.order?.blockchainOrderId}</span>
      </p>
      <p className="text-xs text-slate-400 mt-2">Updates every few seconds (polling).</p>
      <div className="mt-8">
        <TrackingTimeline events={data.events || []} />
      </div>
    </div>
  );
}
