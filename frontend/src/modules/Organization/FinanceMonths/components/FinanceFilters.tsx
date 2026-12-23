import { Filter } from 'lucide-react'
import type { FinanceFilterState } from '../financeFilterState'

const STATUS_OPTIONS: FinanceFilterState['status'][] = ['All', 'Open', 'Closed', 'Provisional']

type Props = {
  years: { id: string; name: string }[]
  orgOptions?: string[]
  /** Draft filter values (controlled by the parent) */
  value: FinanceFilterState
  onChange: (next: FinanceFilterState) => void
  /** Called when the user clicks Apply Filters */
  onApply: () => void
}

const selectClass =
  'h-10 w-full rounded-xl border border-slate-200 bg-[#F5F7FB] px-3 text-xs text-slate-600 outline-none focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10'

export default function FinanceFilters({ years, orgOptions = [], value, onChange, onApply }: Props) {
  const set = <K extends keyof FinanceFilterState>(key: K, v: FinanceFilterState[K]) =>
    onChange({ ...value, [key]: v })

  return (
    <div className="mb-5 rounded-[14px] border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Filter size={13} />
          <span className="uppercase tracking-wide">Filters</span>
        </div>

        {/* Accounting Year */}
        <select
          aria-label="Accounting year"
          value={value.yearId}
          onChange={(e) => set('yearId', e.target.value)}
          className={`${selectClass} lg:w-44`}
        >
          <option value="">All years</option>
          {years.map((year) => (
            <option key={year.id} value={year.id}>
              {year.name}
            </option>
          ))}
        </select>

        {/* Organization */}
        <select
          aria-label="Organization"
          value={value.organization}
          onChange={(e) => set('organization', e.target.value)}
          className={`${selectClass} lg:w-48`}
        >
          <option value="">Organization</option>
          {orgOptions.map((org) => (
            <option key={org} value={org}>
              {org}
            </option>
          ))}
        </select>

        {/* Search month */}
        <input
          type="text"
          value={value.search}
          onChange={(e) => set('search', e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onApply()
          }}
          placeholder="Search month..."
          className={`${selectClass} min-w-0 flex-1 placeholder:text-slate-400`}
        />

        {/* Status */}
        <select
          aria-label="Status"
          value={value.status}
          onChange={(e) => set('status', e.target.value as FinanceFilterState['status'])}
          className={`${selectClass} lg:w-40`}
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status === 'All' ? 'All Status' : status}
            </option>
          ))}
        </select>

        {/* Apply */}
        <button
          type="button"
          onClick={onApply}
          className="h-10 shrink-0 cursor-pointer rounded-xl bg-[linear-gradient(#093055,#043793)] px-6 text-xs font-semibold text-white transition hover:opacity-95"
        >
          Apply Filters
        </button>
      </div>
    </div>
  )
}
