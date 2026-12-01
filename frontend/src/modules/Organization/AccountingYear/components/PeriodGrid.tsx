import { AccountingYear, Period } from "@/types/accounting";
import PeriodCard from "./PeriodCard";
import { CalendarDays } from "lucide-react";

type Props = {
  year: AccountingYear;
  periods: Period[];
  onPeriodClick?: (period: Period) => void;
};

export default function PeriodGrid({ year, periods, onPeriodClick }: Props) {
  const totalExpectedPeriods = 12;

  const closedCount = periods.filter(
    (period) => period.status === "Closed",
  ).length;

  console.log("Period Summary Debug:", {
  year: year.label,
  totalPeriods: periods.length,
  closedCount,
  statuses: periods.map((period) => ({
    month: period.month,
    year: period.year,
    status: period.status,
  })),
});

  const completionPercentage = Math.min(
    100,
    Math.round((closedCount / totalExpectedPeriods) * 100),
  );

  const currentPeriod = periods.find(
    (period) => period.isCurrentPeriod === true,
  );

  const lastClosedPeriod = [...periods]
    .filter((period) => period.status === "Closed")
    .sort((a, b) => {
      const dateA = new Date(
        Number(a.year),
        new Date(`${a.month} 1`).getMonth(),
      ).getTime();
      const dateB = new Date(
        Number(b.year),
        new Date(`${b.month} 1`).getMonth(),
      ).getTime();
      return dateB - dateA;
    })[0];

  const currentPeriodLabel = currentPeriod
    ? `${currentPeriod.month} ${currentPeriod.year}`
    : "—";

  const lastClosedLabel = lastClosedPeriod
    ? `${lastClosedPeriod.month} ${lastClosedPeriod.year}`
    : "—";
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 mb-6 pb-4 border-b border-slate-100">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-[#043793]">
              {year.label} — Period Grid
            </h2>

            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                year.status === "Closed"
                  ? "bg-emerald-100 text-emerald-700"
                  : year.status === "Active"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {year.status}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <CalendarDays size={13} className="text-slate-400" />
            {year.dateRange}
          </p>
        </div>
      </div>

      {/* Period Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <p className="text-xs text-slate-500">Financial Year</p>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            {year.label}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <p className="text-xs text-slate-500">Generated</p>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            {periods.length}/{totalExpectedPeriods}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <p className="text-xs text-slate-500">Closed</p>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            {closedCount}/{totalExpectedPeriods}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <p className="text-xs text-slate-500">Current Period</p>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            {currentPeriodLabel}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <p className="text-xs text-slate-500">Last Closed</p>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            {lastClosedLabel}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-500">Year Completion</p>
            <p className="text-xs font-semibold text-slate-700">
              {completionPercentage}%
            </p>
          </div>

          <div className="w-full h-2 bg-slate-200 rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 mb-6">
        {periods.map((period) => (
          <PeriodCard
            key={period.month}
            period={period}
            onClick={() => onPeriodClick?.(period)}
          />
        ))}
      </div>

      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-600 font-medium">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
          <span>Closed</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500 ring-2 ring-blue-100" />
          <span>Open / Current</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300 ring-2 ring-slate-100" />
          <span>Pending</span>
        </div>
      </div>
    </div>
  );
}
