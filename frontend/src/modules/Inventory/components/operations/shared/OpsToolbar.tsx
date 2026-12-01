import { useState } from 'react'
import { Popover, Select } from 'antd'
import { ArrowDownLeft, ArrowUpRight, Plus, Search, SlidersHorizontal } from 'lucide-react'

/** Inline search field used in the operations toolbars (design: 200px rounded input). */
export function OpsSearch({
  value,
  onChange,
  placeholder = 'Search...',
  width = 'w-56',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  width?: string
}) {
  return (
    <div className="relative">
      <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={`h-8 ${width} rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC]`}
      />
    </div>
  )
}

export function OpsGhostButton({
  icon,
  label,
  onClick,
}: {
  icon?: React.ReactNode
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] transition hover:bg-slate-50"
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

export function OpsPrimaryButton({
  icon,
  label,
  onClick,
}: {
  icon?: React.ReactNode
  label: string
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 items-center gap-1.5 rounded-lg bg-[#155DFC] px-3 text-xs font-medium text-white shadow-xs transition hover:bg-[#1048c7]"
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

type FilterField = { key: string; label: string; options: { label: string; value: string }[] }

/** Toolbar with title, record count, search, filter popover and actions. */
export default function OpsToolbar({
  title,
  count,
  search,
  onSearch,
  filters = [],
  values = {},
  onChange,
  actions,
  titleTrailing,
}: {
  title: React.ReactNode
  count?: number
  search: string
  onSearch: (value: string) => void
  filters?: FilterField[]
  values?: Record<string, string | undefined>
  onChange?: (key: string, value: string | undefined) => void
  actions?: React.ReactNode
  titleTrailing?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const activeCount = Object.values(values).filter(Boolean).length

  return (
    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-bold leading-tight text-[#0F2A66]">{title}</h2>
            {titleTrailing}
          </div>
          {count !== undefined && (
            <span className="text-[11px] text-[#8095AE]">{count} records</span>
          )}
        </div>
        <OpsSearch value={search} onChange={onSearch} />
        {filters.length > 0 && (
          <Popover
            trigger="click"
            open={open}
            onOpenChange={setOpen}
            placement="bottomLeft"
            content={
              <div className="w-56 space-y-3">
                {filters.map((filter) => (
                  <label key={filter.key} className="block text-xs">
                    <span className="mb-1 block text-slate-600">{filter.label}</span>
                    <Select
                      size="small"
                      allowClear
                      placeholder="All"
                      value={values[filter.key]}
                      options={filter.options}
                      onChange={(value) => onChange?.(filter.key, value)}
                      style={{ width: '100%' }}
                    />
                  </label>
                ))}
                {activeCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      filters.forEach((filter) => onChange?.(filter.key, undefined))
                      setOpen(false)
                    }}
                    className="text-xs text-[#155DFC] hover:underline"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            }
          >
            <span className="inline-flex">
              <OpsGhostButton
                icon={<SlidersHorizontal size={13} className="text-slate-500" />}
                label={activeCount ? `Filters (${activeCount})` : 'Filters'}
              />
            </span>
          </Popover>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function OpsExportButton() {
  return <OpsGhostButton icon={<ArrowUpRight size={13} className="text-slate-500" />} label="Export" />
}

export function OpsImportButton() {
  return <OpsGhostButton icon={<ArrowDownLeft size={13} className="text-slate-500" />} label="Import" />
}

export function OpsNewButton({ label, onClick }: { label: string; onClick?: () => void }) {
  return <OpsPrimaryButton icon={<Plus size={14} />} label={label} onClick={onClick} />
}

/** Chips filter row used on the Stock Count list ("All 4 · Counting 1 ..."). */
export function OpsChips({
  items,
  active,
  onChange,
}: {
  items: { key: string; label: string; count: number }[]
  active: string
  onChange: (key: string) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((item) => {
        const isActive = active === item.key
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onChange(item.key)}
            className={`flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition ${
              isActive
                ? 'bg-[#155DFC] text-white'
                : 'bg-[#F1F5F9] text-[#475569] hover:bg-slate-200'
            }`}
          >
            <span>{item.label}</span>
            <span
              className={`rounded-full px-1.5 text-[10px] ${
                isActive ? 'bg-white/20 text-white' : 'bg-white text-[#64748B]'
              }`}
            >
              {item.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
