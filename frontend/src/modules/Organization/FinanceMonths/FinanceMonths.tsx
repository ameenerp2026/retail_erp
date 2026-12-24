import { useMemo, useState } from "react";
import { Download, Plus, RefreshCw, X } from "lucide-react";
import toast from "react-hot-toast";
import PeriodTable from "./components/FinanceTable";
import FinanceSetupStatCards from "./components/FinanceSetupStatCards";
import FinanceActivityTimeline from "./components/FinanceActivityTimeline";
import PeriodDetailPanel from "./components/FinanceDetailPanel";
import { useAuth } from "@/context/useAuth";
import FinanceFilters from "./components/FinanceFilters";
import {
  DEFAULT_FINANCE_FILTERS,
  type FinanceFilterState,
} from "./financeFilterState";
import { toFinanceActivity } from "./financeActivity";
import {
  useGetFinanceMonths,
  useSyncFinanceMonths,
  useCreateFinanceAdjustment,
} from "@/hooks/admin/organization/useFinanceService";
import type { FinancePeriod, FinanceStat } from "@/types/finance";
import {
  deriveFinancialYearUTC,
  formatDateUTC,
  formatDateTime24,
} from "@/utils/dateFormat";
import { exportToPDF, type ExportColumn } from "@/utils/exportData";
import { getApiErrorMessage } from "@/utils/apiError";

const financeColumns: ExportColumn<FinancePeriod>[] = [
  { header: "Period", accessor: (p) => p.period },
  {
    header: "Start Date",
    accessor: (p) => (p.startDate ? formatDateUTC(p.startDate) : "—"),
  },
  {
    header: "End Date",
    accessor: (p) => (p.endDate ? formatDateUTC(p.endDate) : "—"),
  },
  { header: "Finance Status", accessor: (p) => p.financeStatus },
  {
    header: "Last Modified",
    accessor: (p) =>
      p.updatedAt
        ? formatDateTime24(p.updatedAt)
        : p.lastModified
          ? formatDateTime24(p.lastModified)
          : "—",
  },
];

function getPeriodFy(period: FinancePeriod): string {
  return (
    period.accountingYear?.yearName ||
    period.accountingYearName ||
    period.fy ||
    deriveFinancialYearUTC(period.startDate)
  );
}

export default function FinanceMonths() {
  const { hasPermission } = useAuth();
  const [draftFilters, setDraftFilters] = useState<FinanceFilterState>(
    DEFAULT_FINANCE_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<FinanceFilterState>(
    DEFAULT_FINANCE_FILTERS,
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);

  // Create Adjustment modal state
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [adjPeriodId, setAdjPeriodId] = useState<string>("");
  const [adjStatus, setAdjStatus] = useState<"Open" | "Closed" | "Provisional">("Open");
  const [adjReason, setAdjReason] = useState("");

  const { data: financeMonths = [], isLoading: periodsLoading } =
    useGetFinanceMonths();
  const syncMutation = useSyncFinanceMonths();
  const adjustmentMutation = useCreateFinanceAdjustment();

  const years = useMemo(() => {
    const names = new Map<string, string>();
    for (const period of financeMonths) {
      if (period.accountingYear) {
        names.set(String(period.accountingYear.id), period.accountingYear.yearName);
      } else if (period.accountingYearId && (period.accountingYearName || period.fy)) {
        names.set(
          String(period.accountingYearId),
          period.accountingYearName || period.fy || "",
        );
      }
    }
    return [...names].map(([id, name]) => ({ id, name }));
  }, [financeMonths]);

  const orgOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of financeMonths) {
      if (p.organization) set.add(p.organization);
      if (p.organizationGroupName) set.add(p.organizationGroupName);
      if (p.organizationUnitName) set.add(p.organizationUnitName);
    }
    return Array.from(set).sort();
  }, [financeMonths]);

  const filteredPeriods = useMemo(() => {
    const { search, status, yearId, organization } = appliedFilters;
    const orgNeedle = organization.trim().toLowerCase();
    const needle = search.trim().toLowerCase();

    return financeMonths.filter((period: FinancePeriod) => {
      if (yearId && String(period.accountingYearId) !== yearId) {
        return false;
      }

      if (orgNeedle) {
        const candidates = [
          period.organization,
          period.organizationGroupName,
          period.organizationUnitName,
        ]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase());
        if (!candidates.some((c) => c === orgNeedle || c.includes(orgNeedle))) {
          return false;
        }
      }

      if (
        status !== "All" &&
        period.financeStatus?.toUpperCase() !== status.toUpperCase()
      ) {
        return false;
      }

      if (needle) {
        const matchPeriod = period.period?.toLowerCase().includes(needle);
        const matchFy = getPeriodFy(period).toLowerCase().includes(needle);
        const matchOrg = period.organization?.toLowerCase().includes(needle);
        if (!matchPeriod && !matchFy && !matchOrg) {
          return false;
        }
      }

      return true;
    });
  }, [financeMonths, appliedFilters]);

  const selectedPeriod = useMemo(() => {
    if (!selectedPeriodId) return null;
    return financeMonths.find((p) => p.id === selectedPeriodId) ?? null;
  }, [selectedPeriodId, financeMonths]);

  const activity = useMemo(
    () => toFinanceActivity(filteredPeriods),
    [filteredPeriods],
  );

  // Summary cards computed strictly from filteredPeriods (no hardcoded fallbacks!)
  const stats = useMemo<FinanceStat[]>(() => {
    const openCount = filteredPeriods.filter(
      (x: FinancePeriod) => x.financeStatus?.toUpperCase() === "OPEN",
    ).length;
    const closedCount = filteredPeriods.filter(
      (x: FinancePeriod) => x.financeStatus?.toUpperCase() === "CLOSED",
    ).length;
    const provisionalCount = filteredPeriods.filter(
      (x: FinancePeriod) => x.financeStatus?.toUpperCase() === "PROVISIONAL",
    ).length;

    return [
      {
        id: "open",
        type: "open",
        label: "Open Periods",
        value: String(openCount),
      },
      {
        id: "closed",
        type: "closed",
        label: "Closed Periods",
        value: String(closedCount),
      },
      {
        id: "provisional",
        type: "provisional",
        label: "Provisional",
        value: String(provisionalCount),
      },
    ];
  }, [filteredPeriods]);

  const applyFilters = () => {
    setAppliedFilters(draftFilters);
    setSelectedPeriodId(null);
  };

  const handleSyncFy = () => {
    const selectedYearId = appliedFilters.yearId || draftFilters.yearId;
    const parsedYearId = selectedYearId ? Number(selectedYearId) : undefined;
    const payload =
      parsedYearId && Number.isInteger(parsedYearId) && parsedYearId > 0
        ? { accountingYearId: parsedYearId }
        : undefined;

    syncMutation.mutate(payload, {
      onSuccess: (res) => {
        toast.success(res.message || "Finance months synced successfully.");
      },
      onError: (err) => {
        toast.error(getApiErrorMessage(err, "Failed to sync finance months."));
      },
    });
  };

  const openAdjustmentModal = () => {
    const defaultTarget =
      selectedPeriod ?? filteredPeriods[0] ?? financeMonths[0] ?? null;
    setAdjPeriodId(defaultTarget ? String(defaultTarget.id) : "");
    const statusCap = defaultTarget?.financeStatus
      ? defaultTarget.financeStatus.charAt(0).toUpperCase() +
        defaultTarget.financeStatus.slice(1).toLowerCase()
      : "Open";
    setAdjStatus(
      statusCap === "Closed" || statusCap === "Provisional" ? statusCap : "Open",
    );
    setAdjReason("");
    setAdjustmentOpen(true);
  };

  const handleSubmitAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number(adjPeriodId);
    if (!Number.isInteger(id) || id <= 0) {
      toast.error("Please select a finance period.");
      return;
    }
    if (!adjReason.trim()) {
      toast.error("Please enter a reason or adjustment note.");
      return;
    }

    adjustmentMutation.mutate(
      {
        financeMonthId: id,
        financeStatus: adjStatus,
        reason: adjReason.trim(),
      },
      {
        onSuccess: (res) => {
          toast.success(res.message || "Adjustment recorded successfully.");
          setAdjustmentOpen(false);
          setAdjReason("");
        },
        onError: (err) => {
          toast.error(
            getApiErrorMessage(err, "Failed to record finance adjustment."),
          );
        },
      },
    );
  };

  if (!hasPermission("ACCOUNT_GROUP_VIEW")) {
    return <p>You do not have permission to view finance months.</p>;
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">Finance Months</h1>
          <p className="page-subtitle">
            Finance periods of your accounting years
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            onClick={() =>
              exportToPDF(filteredPeriods, financeColumns, {
                filename: "finance-months.pdf",
                title: "Finance Months",
              })
            }
            className="flex h-9 cursor-pointer items-center gap-2 rounded-[14px] border border-slate-200 bg-[#F5F7FB] px-3 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 sm:px-4"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Export Periods</span>
          </button>
          {hasPermission("ACCOUNT_GROUP_EDIT") && (
            <>
              <button
                type="button"
                onClick={handleSyncFy}
                disabled={syncMutation.isPending}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-[14px] border border-slate-200 bg-[#F5F7FB] px-3 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
              >
                <RefreshCw
                  size={13}
                  className={syncMutation.isPending ? "animate-spin" : ""}
                />
                <span className="hidden sm:inline">
                  {syncMutation.isPending ? "Syncing..." : "Sync FY"}
                </span>
              </button>
              <button
                type="button"
                onClick={openAdjustmentModal}
                className="flex h-9 cursor-pointer items-center gap-2 rounded-[14px] bg-[linear-gradient(#093055,#043793)] px-3 text-xs font-semibold text-white transition hover:opacity-95 sm:px-4"
              >
                <Plus size={13} />
                <span className="hidden xs:inline sm:inline">
                  Create Adjustment
                </span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stat Cards — Open / Closed / Provisional */}
      <FinanceSetupStatCards stats={stats} />

      {/* Filters — Year · Organization · Search · Status · Apply */}
      <FinanceFilters
        years={years}
        orgOptions={orgOptions}
        value={draftFilters}
        onChange={setDraftFilters}
        onApply={applyFilters}
      />

      {/* Table + Activity Timeline / Detail Panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <PeriodTable
          periods={filteredPeriods}
          loading={periodsLoading}
          onSelect={(period) => setSelectedPeriodId(period.id)}
        />
        {selectedPeriod ? (
          <PeriodDetailPanel
            period={selectedPeriod}
            onClose={() => setSelectedPeriodId(null)}
          />
        ) : (
          <FinanceActivityTimeline items={activity} />
        )}
      </div>

      {/* Create Adjustment Modal */}
      {adjustmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-bold text-[#043793]">
                  Create Period Adjustment
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Update period status or record an adjustment entry
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustmentOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitAdjustment} className="space-y-4 p-5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Finance Period
                </label>
                <select
                  value={adjPeriodId}
                  onChange={(e) => {
                    setAdjPeriodId(e.target.value);
                    const found = financeMonths.find(
                      (p) => String(p.id) === e.target.value,
                    );
                    if (found?.financeStatus) {
                      const cap =
                        found.financeStatus.charAt(0).toUpperCase() +
                        found.financeStatus.slice(1).toLowerCase();
                      if (cap === "Open" || cap === "Closed" || cap === "Provisional") {
                        setAdjStatus(cap);
                      }
                    }
                  }}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F7FB] px-3 text-xs text-slate-700 outline-none focus:border-[#043793]"
                  required
                >
                  <option value="">Select period...</option>
                  {financeMonths.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.period} ({getPeriodFy(p)}) — {p.financeStatus}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Target Status
                </label>
                <select
                  value={adjStatus}
                  onChange={(e) =>
                    setAdjStatus(e.target.value as "Open" | "Closed" | "Provisional")
                  }
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F5F7FB] px-3 text-xs text-slate-700 outline-none focus:border-[#043793]"
                >
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                  <option value="Provisional">Provisional</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Adjustment Reason / Note
                </label>
                <textarea
                  rows={3}
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="Describe the adjustment (e.g., Audit reconciliation, late invoice posting)..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F5F7FB] px-3 py-2 text-xs text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#043793]"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustmentOpen(false)}
                  className="h-9 cursor-pointer rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjustmentMutation.isPending}
                  className="h-9 cursor-pointer rounded-xl bg-[linear-gradient(#093055,#043793)] px-5 text-xs font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {adjustmentMutation.isPending ? "Saving..." : "Save Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
