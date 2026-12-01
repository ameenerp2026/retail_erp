import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Download,
  Play,
  RotateCcw,
  Search,
} from 'lucide-react'
import type { ActivityActorTone, ActivityEntry, ActivityEventTone } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { OpsGhostButton, OpsPrimaryButton } from '../shared/OpsToolbar'
import { OpsTable } from '../shared/OpsUI'

const EVENT_STYLES: Record<ActivityEventTone, { icon: React.ReactNode; circle: string; chip: string }> = {
  approved: {
    icon: <Check size={11} strokeWidth={2.6} />,
    circle: 'bg-[#ECFDF5] text-[#059669]',
    chip: 'bg-[#ECFDF5] text-[#047857]',
  },
  shortage: {
    icon: <AlertTriangle size={10} />,
    circle: 'bg-[#FFF7ED] text-[#F59E0B]',
    chip: 'bg-[#FFF7ED] text-[#B45309]',
  },
  progress: {
    icon: <Play size={9} className="fill-current" />,
    circle: 'bg-[#EFF6FF] text-[#155DFC]',
    chip: 'bg-[#EFF6FF] text-[#155DFC]',
  },
  draft: {
    icon: <Clock size={10} />,
    circle: 'bg-[#334155] text-white',
    chip: 'bg-[#F1F5F9] text-[#475569]',
  },
}

const TYPE_STYLES: Record<string, string> = {
  GRN: 'bg-[#EFF6FF] text-[#155DFC]',
  'Return Receipt': 'bg-[#ECFDF5] text-[#047857]',
  'Stock Count': 'bg-[#EEF2FF] text-[#4338CA]',
  'Stock Transfer': 'bg-[#EFF6FF] text-[#155DFC]',
}

const ACTOR_TONES: Record<ActivityActorTone, string> = {
  blue: 'bg-[#EFF6FF] text-[#155DFC]',
  amber: 'bg-[#FFF7ED] text-[#C2410C]',
  green: 'bg-[#ECFDF5] text-[#047857]',
  orange: 'bg-[#FFF7ED] text-[#EA580C]',
}

/** Bordered filter field used in the Activity filter card. */
function FilterField({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#F1F5F9] text-slate-500">
        {icon}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-[9px] font-medium uppercase tracking-[0.06em] text-[#94A3B8]">
          {label}
        </span>
        {children}
      </span>
    </div>
  )
}

function FilterSelect({
  value,
  options,
  placeholder,
  onChange,
}: {
  value: string
  options: string[]
  placeholder: string
  onChange: (value: string) => void
}) {
  return (
    <span className="relative flex items-center">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-4 appearance-none bg-transparent pr-4 text-[11.5px] font-medium text-[#334155] outline-none"
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <ChevronDown size={11} className="pointer-events-none absolute right-0 text-slate-500" />
    </span>
  )
}

function Pager({
  page,
  pages,
  onChange,
}: {
  page: number
  pages: number
  onChange: (page: number) => void
}) {
  const items: (number | 'ellipsis')[] =
    pages <= 5 ? Array.from({ length: pages }, (_, index) => index + 1) : [1, 2, 3, 'ellipsis', pages]

  return (
    <span className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-400 transition hover:bg-slate-50 disabled:opacity-40"
      >
        <ChevronLeft size={12} />
      </button>
      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-1 text-slate-400">
            ...
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            className={`flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-[11px] font-semibold transition ${
              item === page
                ? 'bg-[#155DFC] text-white'
                : 'border border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
            }`}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={page === pages}
        onClick={() => onChange(page + 1)}
        className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-slate-400 transition hover:bg-slate-50 disabled:opacity-40"
      >
        <ChevronRight size={12} />
      </button>
    </span>
  )
}

export default function ActivityTab() {
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-activity'],
    queryFn: inventoryOperationsService.getActivity,
  })
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [actor, setActor] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const documentTypes = useMemo(
    () => [...new Set(entries.map((entry) => entry.documentType))],
    [entries],
  )
  const actors = useMemo(() => [...new Set(entries.map((entry) => entry.actor))], [entries])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return entries.filter(
      (entry) =>
        (!term ||
          [entry.event, entry.document, entry.documentType, entry.warehouse, entry.summary, entry.actor].some(
            (value) => value.toLowerCase().includes(term),
          )) &&
        (!type || entry.documentType === type) &&
        (!actor || entry.actor === actor),
    )
  }, [entries, search, type, actor])

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, pages)
  const start = filtered.length ? (current - 1) * pageSize + 1 : 0
  const end = Math.min(current * pageSize, filtered.length)
  const rows = filtered.slice((current - 1) * pageSize, current * pageSize)

  const columns: ColumnsType<ActivityEntry> = [
    {
      title: (
        <span className="inline-flex items-center gap-1">
          Event <ChevronsUpDown size={10} className="text-slate-400" />
        </span>
      ),
      dataIndex: 'event',
      width: 150,
      render: (_value, record) => {
        const style = EVENT_STYLES[record.tone]
        return (
          <span className="flex items-start gap-2.5">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${style.circle}`}
            >
              {style.icon}
            </span>
            <span
              className={`inline-flex w-fit items-center rounded-md px-2 py-0.5 text-[11px] font-medium leading-snug ${style.chip}`}
            >
              {record.event}
            </span>
          </span>
        )
      },
    },
    {
      title: 'Document',
      dataIndex: 'document',
      width: 120,
      render: (value: string) => (
        <span className="font-mono text-[11px] font-medium text-[#155DFC]">{value}</span>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'documentType',
      width: 108,
      render: (value: string) => (
        <span
          className={`inline-flex w-fit items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
            TYPE_STYLES[value] ?? 'bg-slate-100 text-slate-500'
          }`}
        >
          {value}
        </span>
      ),
    },
    {
      title: 'Warehouse',
      dataIndex: 'warehouse',
      width: 122,
      render: (value: string, record) => (
        <span className="flex flex-col leading-snug">
          <span className="text-[11.5px] font-medium text-[#334155]">{value}</span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.03em] text-[#94A3B8]">
            {record.warehouseCode}
          </span>
        </span>
      ),
    },
    {
      title: 'Summary',
      dataIndex: 'summary',
      render: (value: string, record) => (
        <span className="text-[11.5px] leading-relaxed text-[#334155]">
          {value}{' '}
          <span className="font-semibold text-[#0F2A66]">{record.amount}</span>
        </span>
      ),
    },
    {
      title: 'Performed By',
      dataIndex: 'actor',
      width: 140,
      render: (value: string, record) => (
        <span className="flex items-center gap-2">
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9.5px] font-semibold ${
              ACTOR_TONES[record.actorTone]
            }`}
          >
            {record.actorInitials}
          </span>
          <span className="flex flex-col leading-snug">
            <span className="text-[11.5px] font-medium text-[#334155]">{value}</span>
            <span
              className={`text-[10px] ${
                record.actorRole === 'Self-approved'
                  ? 'italic text-[#B45309]'
                  : 'text-[#94A3B8]'
              }`}
            >
              {record.actorRole}
            </span>
          </span>
        </span>
      ),
    },
    {
      title: 'Date & Time',
      dataIndex: 'date',
      width: 104,
      render: (value: string, record) => (
        <span className="flex flex-col leading-snug">
          <span className="text-[11.5px] font-medium text-[#334155]">{value}</span>
          <span className="flex items-center gap-1 text-[10px] text-[#94A3B8]">
            <Clock size={9} />
            {record.time}
          </span>
        </span>
      ),
    },
  ]

  const resetFilters = () => {
    setSearch('')
    setType('')
    setActor('')
    setPage(1)
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="text-[19px] font-bold leading-tight tracking-tight text-[#0F2A66]">Activity</h1>
        <p className="mt-1 text-[12px] text-[#64748B]">
          Monitor all activities performed on products, including creation, updates, pricing, and approvals.
        </p>
      </div>

      <div className="mb-3 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <FilterField icon={<CalendarDays size={11} />} label="Date Range">
            <span className="text-[11.5px] font-medium text-[#334155]">
              Jan 01, 2025 – Jan 31, 2025
            </span>
          </FilterField>

          <FilterField icon={<Search size={11} />} label="Product Code">
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Search product code..."
              className="h-4 w-40 bg-transparent text-[11.5px] font-medium text-[#334155] outline-none placeholder:font-normal placeholder:text-[#94A3B8]"
            />
          </FilterField>

          <FilterField icon={<Clock size={11} />} label="Activity Type">
            <FilterSelect
              value={type}
              options={documentTypes}
              placeholder="All Activities"
              onChange={(value) => {
                setType(value)
                setPage(1)
              }}
            />
          </FilterField>

          <FilterField icon={<Check size={11} />} label="Performed By">
            <FilterSelect
              value={actor}
              options={actors}
              placeholder="All Users"
              onChange={(value) => {
                setActor(value)
                setPage(1)
              }}
            />
          </FilterField>

          <OpsGhostButton icon={<RotateCcw size={12} className="text-slate-500" />} label="Reset" onClick={resetFilters} />
        </div>

        <div className="flex items-center justify-end">
          <OpsPrimaryButton icon={<Download size={13} />} label="Export" />
        </div>
      </div>

      <OpsTable
        columns={columns}
        data={rows}
        loading={isLoading}
        footerLeft={
          <span className="flex flex-wrap items-center gap-3">
            <span>
              Showing {start} – {end} of {filtered.length} activities
            </span>
            <span className="flex items-center gap-1.5">
              Rows per page
              <span className="relative flex items-center">
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value))
                    setPage(1)
                  }}
                  className="h-6 appearance-none rounded border border-slate-200 bg-white pl-2 pr-5 text-[11px] text-[#334155] outline-none"
                >
                  {[10, 25, 50].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <ChevronDown size={10} className="pointer-events-none absolute right-1.5 text-slate-400" />
              </span>
            </span>
          </span>
        }
        footerRight={
          <Pager
            page={current}
            pages={pages}
            onChange={(next) => setPage(Math.min(Math.max(next, 1), pages))}
          />
        }
      />
    </div>
  )
}
