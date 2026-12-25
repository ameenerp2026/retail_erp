import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import PageLoader from "@/components/shared/PageLoader";
import { useAuth } from "@/context/useAuth";
import PosCard from "../../components/PosCard";
import { MONTHS, stateName, useLogo, useOrganisation } from "./organisation.api";
import SubscriptionCard from "./SubscriptionCard";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-semibold text-slate-800">{children || "—"}</dd>
    </div>
  );
}

export default function OrganisationView() {
  const { hasPermission } = useAuth();
  const { data: organisation, isPending } = useOrganisation();
  const { data: logo } = useLogo(organisation?.logoUpdatedAt);

  if (isPending) return <PageLoader />;
  if (!organisation) return null;

  const address = [organisation.addressLine1, organisation.addressLine2].filter(Boolean).join(", ");

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Organisation</h1>
          <p className="page-subtitle">
            One organisation per business. Prints on every invoice, label and GST document.
          </p>
        </div>
        {hasPermission("ORG_GROUP_EDIT") && (
          <Link
            to="edit"
            className="rounded-lg bg-[#155DFC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f4bd0]"
          >
            Edit organisation
          </Link>
        )}
      </div>

      {!organisation.profileComplete && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This profile is not complete. Legal name, PAN and address must be saved before you can add
          a store.
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          <PosCard title="Business details">
            <dl className="grid gap-4 sm:grid-cols-3">
              <Detail label="Legal name">{organisation.legalName}</Detail>
              <Detail label="Trade name">{organisation.tradeName}</Detail>
              <Detail label="PAN">{organisation.pan}</Detail>
              <Detail label="Contact email">{organisation.contactEmail}</Detail>
              <Detail label="Contact phone">{organisation.contactPhone}</Detail>
              <Detail label="Financial year starts">
                {MONTHS[organisation.financialYearStartMonth - 1]}
              </Detail>
              <Detail label="Time zone">IST (UTC+05:30)</Detail>
              <Detail label="Currency">INR (₹)</Detail>
              <Detail label="Created">{dateTime.format(new Date(organisation.createdAt))}</Detail>
            </dl>
          </PosCard>

          <PosCard title="Registered address">
            <dl className="grid gap-4 sm:grid-cols-4">
              <Detail label="Address">{address}</Detail>
              <Detail label="City">{organisation.city}</Detail>
              <Detail label="State">{stateName(organisation.state)}</Detail>
              <Detail label="PIN code">{organisation.pinCode}</Detail>
            </dl>
          </PosCard>

          <PosCard title="GSTIN">
            {organisation.gstins.length === 0 ? (
              <p className="text-sm text-slate-500">No GSTIN has been added yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {organisation.gstins.map((gstin) => (
                  <dl key={gstin.id} className="grid gap-4 py-3 first:pt-0 last:pb-0 sm:grid-cols-3">
                    <Detail label="GSTIN">{gstin.gstin}</Detail>
                    <Detail label="State">
                      {gstin.gstin.slice(0, 2)} · {stateName(gstin.state)}
                    </Detail>
                    <Detail label="Registration type">
                      <span className="capitalize">{gstin.registrationType.toLowerCase()}</span>
                    </Detail>
                    <Detail label="Status">
                      <span className="capitalize">{gstin.status.toLowerCase()}</span>
                    </Detail>
                    <Detail label="Locations using it">{String(gstin.locationCount)}</Detail>
                  </dl>
                ))}
              </div>
            )}
          </PosCard>
        </div>

        <div className="space-y-4">
          <PosCard title="Logo">
            <div className="flex h-28 items-center justify-center rounded-lg bg-slate-100">
              {logo ? (
                <img src={logo} alt="Organisation logo" className="max-h-24 max-w-full object-contain" />
              ) : (
                <span className="text-sm text-slate-500">
                  {organisation.logoUpdatedAt ? "Loading..." : "No logo yet"}
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">Prints on invoices and labels.</p>
          </PosCard>

          <SubscriptionCard organisation={organisation} />

          <PosCard title="Activity">
            {organisation.activity.length === 0 ? (
              <p className="text-sm text-slate-500">No changes recorded yet.</p>
            ) : (
              <ul className="space-y-4">
                {organisation.activity.map((entry) => (
                  <li key={entry.id} className="border-l-2 border-slate-200 pl-3 text-sm">
                    <p className="break-words text-slate-800">
                      <span className="font-semibold">{entry.userName ?? "Unknown user"}</span>:{" "}
                      {entry.description}
                    </p>
                    <p className="text-xs text-slate-500">
                      {dateTime.format(new Date(entry.createdAt))}
                    </p>
                    {entry.changes && entry.changes.length > 0 && (
                      <details className="mt-1 text-xs text-slate-600">
                        <summary className="cursor-pointer text-[#155DFC]">Old and new values</summary>
                        <ul className="mt-1 space-y-1">
                          {entry.changes.map(({ field, before, after }) => (
                            <li key={field} className="break-words">
                              {field}: {before || "empty"} → {after || "empty"}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </PosCard>
        </div>
      </div>
    </div>
  );
}
