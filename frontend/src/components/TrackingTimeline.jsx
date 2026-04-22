import { formatDateTime } from "../utils/formatTime.js";

const STEPS = [
  { key: "ORDER_CREATED", label: "Order created", badge: "Created" },
  { key: "PAYMENT_DEPOSITED", label: "Payment deposited", badge: "Funded" },
  { key: "SHIPPED", label: "Shipped", badge: "Shipped" },
  { key: "DELIVERY_CONFIRMED", label: "Delivery confirmed", badge: "Delivered" },
];

export default function TrackingTimeline({ events = [] }) {
  const reached = new Set(events.map((e) => e.status));

  return (
    <div className="relative pl-8">
      <div className="timeline-line" aria-hidden />
      <ol className="space-y-6">
        {STEPS.map((step, idx) => {
          const event = events.find((e) => e.status === step.key);
          const done = reached.has(step.key);
          const isLast = idx === STEPS.length - 1;
          return (
            <li key={step.key} className="relative flex gap-4">
              <span
                className={`absolute left-0 top-1 flex h-6 w-6 items-center justify-center rounded-full border-2 text-xs font-bold z-10 bg-white ${
                  done
                    ? "border-trust-500 bg-trust-500 text-white"
                    : "border-slate-300 text-slate-400"
                }`}
              >
                {done ? "✓" : idx + 1}
              </span>
              <div className="flex-1 pb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-medium ${done ? "text-slate-900" : "text-slate-400"}`}>
                    {step.label}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      done ? "bg-trust-100 text-trust-800" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {step.badge}
                  </span>
                </div>
                {event && (
                  <p className="text-xs text-slate-500 mt-1 font-mono">
                    {formatDateTime(event.timestamp)} — {event.message}
                  </p>
                )}
              </div>
              {!isLast && <div className="hidden" />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
