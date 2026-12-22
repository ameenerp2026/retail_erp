import { useMemo, useState } from "react";
import { Download } from "lucide-react";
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
import { useGetFinanceMonths } from "@/hooks/admin/organization/useFinanceService";
import type { FinancePeriod, FinanceStat } from "@/types/finance";
import { formatDate, formatDateTime } from "@/utils/dateFormat";
import { exportToPDF, type ExportColumn } from "@/utils/exportData";

const financeColumns: ExportColumn<FinancePeriod>[] = [
  { header: "Period", accessor: (p) => p.period },
  {
    header: "Start Date",
    accessor: (p) => (p.startDate ? formatDate(p.startDate) : "—"),
  },
  {
    header: "End Date",
    accessor: (p) => (p.endDate ? formatDate(p.endDate) : "—"),
  },
  { header: "Finance Status", accessor: (p) => p.financeStatus },
  {
    header: "Last Modified",
    accessor: (p) =>
      p.updatedAt
        ? formatDateTime(p.updatedAt)
        : p.lastModified
          ? formatDateTime(p.lastModified)
          : "—",
  },
];

export default function FinanceMonths() {
  const { hasPermission } = useAuth();
  const [draftFilters, setDraftFilters] = useState<FinanceFilterState>(
    DEFAULT_FINANCE_FILTERS,
  );
  const [appliedFilters, setAppliedFilters] = useState<FinanceFilterState>(
    DEFAULT_FINANCE_FILTERS,
  );
  const [selectedPeriod, setSelectedPeriod] = useState<FinancePeriod | null>(
    null,
  );

  const { data: financeMonths = [], isLoading: periodsLoading } =
    useGetFinanceMonths();
  const activity = useMemo(() => toFinanceActivity(financeMonths), [financeMonths]);
  const years = useMemo(() => {
    const names = new Map<string, string>();
    for (const { accountingYear } of financeMonths) {
      if (accountingYear) names.set(String(accountingYear.id), accountingYear.yearName);
    }
    return [...names].map(([id, name]) => ({ id, name }));
  }, [financeMonths]);

  const filteredPeriods = useMemo(() => {
    const { search, status, yearId } = appliedFilters;
    const needle = search.trim().toLowerCase();

    return financeMonths.filter((period: FinancePeriod) => {
      if (
        status !== "All" &&
        period.financeStatus?.toUpperCase() !== status.toUpperCase()
      ) {
        return false;
      }
      if (yearId && String(period.accountingYearId) !== yearId) return false;
      if (needle && !period.period?.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }, [financeMonths, appliedFilters]);

  const stats = useMemo<FinanceStat[]>(() => {
    const openCount = financeMonths.filter(
      (x: FinancePeriod) => x.financeStatus?.toUpperCase() === "OPEN",
    ).length;
    const closedCount = financeMonths.filter(
      (x: FinancePeriod) => x.financeStatus?.toUpperCase() === "CLOSED",
    ).length;
    const provisionalCount = financeMonths.filter(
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
  }, [financeMonths]);

  const applyFilters = () => setAppliedFilters(draftFilters);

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
            className="flex h-9 items-center gap-2 rounded-[14px] border border-slate-200 bg-[#F5F7FB] px-3 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 sm:px-4 cursor-pointer"
          >
            <Download size={13} />
            <span className="hidden sm:inline">Export Periods</span>
          </button>
        </div>
      </div>

      {/* Stat Cards — Open / Closed / Provisional */}
      <FinanceSetupStatCards stats={stats} />

      {/* Filters — FY · Organization · Search · Status · Apply */}
      <FinanceFilters
        years={years}
        value={draftFilters}
        onChange={setDraftFilters}
        onApply={applyFilters}
      />

      {/* Table + Activity Timeline / Detail Panel */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <PeriodTable
          periods={filteredPeriods}
          loading={periodsLoading}
          onSelect={(period) => setSelectedPeriod(period)}
        />
        {selectedPeriod ? (
          <PeriodDetailPanel
            period={selectedPeriod}
            onClose={() => setSelectedPeriod(null)}
          />
        ) : (
          <FinanceActivityTimeline items={activity} />
        )}
      </div>
    </div>
  );
}
