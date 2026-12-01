import type { ReactNode } from 'react'
import { Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { AlertTriangle, ChevronLeft, ChevronRight, CircleDot } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { OpsStatus } from '@/types/inventoryOperations'

/* ---------------- Stat cards ---------------- */

type StatTone = 'default' | 'warn' | 'success' | 'danger'

const TONE_STYLES: Record<StatTone, { wrap: string; chip: string; value: string; bar?: string }> = {
  default: { wrap: 'border-slate-200 bg-white', chip: 'bg-[#EFF6FF] text-[#155DFC]', value: 'text-[#0F2A66]' },
  warn: {
    wrap: 'border-[#FDE7C7] bg-[#FFF8ED]',
    chip: 'bg-[#FFEDD5] text-[#C2410C]',
    value: 'text-[#0F2A66]',
    bar: 'bg-[#F59E0B]',
  },
  success: { wrap: 'border-slate-200 bg-white', chip: 'bg-[#ECFDF5] text-[#059669]', value: 'text-[#0F2A66]' },
  danger: { wrap: 'border-slate-200 bg-white', chip: 'bg-[#FEF2F2] text-[#DC2626]', value: 'text-[#0F2A66]' },
}

export function OpsStatCard({
  label,
  value,
  note,
  icon,
  tone = 'default',
}: {
  label: string
  value: ReactNode
  note?: string
  icon?: ReactNode
  tone?: StatTone
}) {
  const style = TONE_STYLES[tone]
  return (
    <div className={`relative overflow-hidden rounded-xl border px-4 py-3.5 sm:px-5 ${style.wrap}`}>
      {style.bar && <span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} />}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium uppercase tracking-[0.04em] text-[#64748B]">
            {label}
          </p>
          <p className={`mt-1 text-[22px] font-bold leading-tight tracking-tight ${style.value}`}>
            {value}
          </p>
        </div>
        {icon && (
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.chip}`}>
            {icon}
          </span>
        )}
      </div>
      {note && <p className="mt-1 text-[11px] text-[#8095AE]">{note}</p>}
    </div>
  )
}

export function OpsStatRow({ children, cols = 3 }: { children: ReactNode; cols?: 3 | 4 }) {
  return (
    <div
      className={`mb-4 grid gap-3 sm:gap-4 ${
        cols === 4 ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4' : 'grid-cols-1 sm:grid-cols-3'
      }`}
    >
      {children}
    </div>
  )
}

/* ---------------- Status pills ---------------- */

const STATUS_STYLES: Record<string, { bg: string; text: string; icon?: 'warn' | 'dot' }> = {
  Draft: { bg: 'bg-slate-100', text: 'text-slate-500' },
  'In transit': { bg: 'bg-[#EEF2FF]', text: 'text-[#155DFC]', icon: 'dot' },
  pending: { bg: 'bg-[#FFF3E4]', text: 'text-[#B45309]', icon: 'warn' },
  Received: { bg: 'bg-[#EEF2FF]', text: 'text-[#155DFC]', icon: 'dot' },
  Cancelled: { bg: 'bg-slate-100', text: 'text-slate-500' },
  Posted: { bg: 'bg-[#ECFDF5]', text: 'text-[#007A55]' },
  'Pending Approval': { bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]' },
  Rejected: { bg: 'bg-[#FEF2F2]', text: 'text-[#C10007]' },
  Counting: { bg: 'bg-[#E0E7FF]', text: 'text-[#4338CA]' },
}

export function OpsStatusPill({ status }: { status: OpsStatus | string }) {
  const style = STATUS_STYLES[status] ?? { bg: 'bg-slate-100', text: 'text-slate-500' }
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${style.bg} ${style.text}`}
    >
      {style.icon === 'warn' && <AlertTriangle size={10} />}
      {style.icon === 'dot' && <CircleDot size={8} className="fill-current" />}
      {status}
    </span>
  )
}

/* ---------------- Table ---------------- */

type OpsTableProps<T extends object> = {
  columns: ColumnsType<T>
  data: T[]
  rowKey?: string
  loading?: boolean
  onRowClick?: (record: T) => void
  footerLeft?: ReactNode
  footerRight?: ReactNode
  scrollX?: number
}

export function OpsTable<T extends object>({
  columns,
  data,
  rowKey = 'id',
  loading,
  onRowClick,
  footerLeft,
  footerRight,
  scrollX,
}: OpsTableProps<T>) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div
        className="
          [&_.ant-table-thead_th]:bg-[#F8FAFC]!
          [&_.ant-table-thead_th]:text-[10px]!
          [&_.ant-table-thead_th]:font-semibold!
          [&_.ant-table-thead_th]:uppercase!
          [&_.ant-table-thead_th]:tracking-[0.07em]!
          [&_.ant-table-thead_th]:text-[#64748B]!
          [&_.ant-table-thead_th]:whitespace-nowrap
          [&_.ant-table-thead_th]:border-b!
          [&_.ant-table-thead_th]:border-slate-200!
          [&_.ant-table-thead_th]:py-2.5!
          [&_.ant-table-thead_th]:px-3!
          [&_.ant-table-thead_th]:before:hidden!
          [&_.ant-table-cell]:text-xs!
          [&_.ant-table-cell]:px-3!
          [&_.ant-table-cell]:py-3!
          [&_.ant-table-cell]:align-middle
          [&_.ant-table-cell]:text-[#334155]
          [&_.ant-table-tbody_td]:border-b
          [&_.ant-table-tbody_td]:border-slate-100
          [&_.ant-table-tbody_tr:hover_td]:bg-slate-50!
          [&_.ant-table-tbody_tr:last-child_td]:border-b-0
        "
      >
        <Table<T>
          columns={columns}
          dataSource={data}
          rowKey={rowKey}
          loading={loading}
          pagination={false}
          scroll={scrollX ? { x: scrollX } : undefined}
          style={{ width: '100%' }}
          onRow={
            onRowClick
              ? (record) => ({ onClick: () => onRowClick(record), className: 'cursor-pointer' })
              : undefined
          }
        />
      </div>
      {(footerLeft || footerRight) && (
        <div className="flex flex-col gap-2 border-t border-slate-100 px-4 py-3 text-[11px] text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <span>{footerLeft}</span>
          <span className="flex items-center gap-2">{footerRight}</span>
        </div>
      )}
    </div>
  )
}

export function OpsPager({ label }: { label: string }) {
  return (
    <>
      <span>{label}</span>
      <span className="flex items-center gap-1">
        <button type="button" className="rounded border border-slate-200 p-1 text-slate-400">
          <ChevronLeft size={12} />
        </button>
        <span className="flex h-6 w-6 items-center justify-center rounded bg-[#155DFC] text-[11px] font-semibold text-white">
          1
        </span>
        <button type="button" className="rounded border border-slate-200 p-1 text-slate-400">
          <ChevronRight size={12} />
        </button>
      </span>
    </>
  )
}

/* ---------------- Cards / headers ---------------- */

export function OpsCard({
  title,
  subtitle,
  actions,
  children,
  className = '',
  bodyClassName = '',
}: {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            {title && <h3 className="text-sm font-bold text-[#0F2A66]">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={bodyClassName || 'px-4 pb-4 sm:px-5'}>{children}</div>
    </section>
  )
}

/** Detail page header: back arrow, doc number, subtitle and right-side actions. */
export function DetailHeader({
  backTo,
  backLabel,
  title,
  subtitle,
  badge,
  actions,
}: {
  backTo: string
  backLabel?: string
  title: string
  subtitle?: ReactNode
  badge?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        <Link
          to={backTo}
          aria-label={backLabel ?? 'Back'}
          className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50"
        >
          <ChevronLeft size={15} />
        </Link>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[19px] font-bold leading-tight tracking-tight text-[#0F2A66]">
              {title}
            </h1>
            {badge}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">{subtitle}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

/** Small hint banner used below forms. */
export function OpsNotice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <div
      className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-[11.5px] leading-relaxed ${
        tone === 'warn'
          ? 'border-[#FDE7C7] bg-[#FFF8ED] text-[#92400E]'
          : 'border-[#DBEAFE] bg-[#F5F9FF] text-[#1D4ED8]'
      }`}
    >
      {tone === 'warn' ? (
        <AlertTriangle size={13} className="mt-0.5 shrink-0" />
      ) : (
        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#155DFC]" />
      )}
      <span>{children}</span>
    </div>
  )
}
