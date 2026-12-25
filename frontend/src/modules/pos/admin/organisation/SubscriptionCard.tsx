import PosCard from "../../components/PosCard";
import type { Organisation } from "./organisation.api";

export default function SubscriptionCard({ organisation }: { organisation: Organisation }) {
  const { planName, storeLimit, activeStores } = organisation;
  const used = storeLimit ? Math.min(100, (activeStores / storeLimit) * 100) : 0;

  return (
    <PosCard title="Subscription">
      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt className="text-slate-500">Plan</dt>
          <dd className="font-semibold text-slate-800">{planName ?? "Not set"}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-slate-500">Active stores</dt>
          <dd className="font-semibold text-slate-800">
            {storeLimit === null ? activeStores : `${activeStores} of ${storeLimit}`}
          </dd>
        </div>
      </dl>
      {storeLimit !== null && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-[#155DFC]" style={{ width: `${used}%` }} />
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Set by Streamys. Contact support to add stores.</p>
    </PosCard>
  );
}
