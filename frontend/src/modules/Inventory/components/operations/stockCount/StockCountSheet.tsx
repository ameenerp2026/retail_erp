import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Barcode, CalendarDays, MapPin, ScanLine, Target, Upload, X } from 'lucide-react'
import { Select } from 'antd'
import type { StockCountLine } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { DetailHeader, OpsCard, OpsStatusPill } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

const NOTE_OPTIONS = ['Found in wrong bin', 'Damaged in bin', 'Label mismatch', 'Found extra stock']
const COUNTERS = ['Arjun Sharma', 'Priya Nair', 'Ravi Menon']

type Filter = 'all' | 'not-counted' | 'counted'

export default function StockCountSheet() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-stock-count-lines'],
    queryFn: inventoryOperationsService.getStockCountLines,
  })

  const [lines, setLines] = useState<StockCountLine[]>(seedLines)
  const [filter, setFilter] = useState<Filter>('not-counted')
  const [search, setSearch] = useState('')
  const [scanValue, setScanValue] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})

  const updateLine = (key: string, patch: Partial<StockCountLine>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const totalLines = 86
  const baseCounted = 52
  const localCounted = lines.filter((line) => line.countedQty !== null && line.countedQty !== undefined).length
  const counted = Math.min(baseCounted + localCounted, totalLines)
  const progress = Math.round((counted / totalLines) * 100)
  const pending = totalLines - counted

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return lines.filter((line) => {
      const isCounted = line.countedQty !== null && line.countedQty !== undefined
      const matchesFilter =
        filter === 'all' || (filter === 'counted' ? isCounted : !isCounted)
      const matchesSearch =
        !term ||
        line.product.toLowerCase().includes(term) ||
        line.sku.toLowerCase().includes(term) ||
        line.bin.toLowerCase().includes(term)
      return matchesFilter && matchesSearch
    })
  }, [lines, filter, search])

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/stock-count"
        backLabel="Back to Stock Count"
        title="CNT-2611-0004"
        badge={<OpsStatusPill status="Counting" />}
        subtitle="Weekly count, aisles A1 to A4 · Mumbai Central"
      />

      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-xl border border-slate-200 bg-white px-4 py-4 sm:grid-cols-2 xl:grid-cols-4 sm:px-5">
          <div className="flex items-start gap-2.5">
            <MapPin size={14} className="mt-0.5 text-slate-400" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.07em] text-[#8095AE]">Warehouse</p>
              <p className="text-xs font-semibold text-[#0F2A66]">Mumbai Central (MUM-CNTRL)</p>
              <p className="text-[11px] text-[#8095AE]">Zone West · Hub 02</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Target size={14} className="mt-0.5 text-slate-400" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.07em] text-[#8095AE]">Scope</p>
              <p className="text-xs font-semibold text-[#0F2A66]">Bins A1-R01 to A4-R06 (32 bins)</p>
              <p className="text-[11px] text-[#8095AE]">Physical verification cycle</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CalendarDays size={14} className="mt-0.5 text-slate-400" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.07em] text-[#8095AE]">Count date</p>
              <p className="text-xs font-semibold text-[#0F2A66]">04-11-2026</p>
              <p className="text-[11px] text-[#8095AE]">Shift: Evening (18:00 – 02:00)</p>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.07em] text-[#8095AE]">Progress</p>
              <p className="text-[11px] font-semibold text-[#155DFC]">{progress}% Done</p>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFF2F7]">
              <div className="h-full rounded-full bg-[#155DFC]" style={{ width: `${progress}%` }} />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#155DFC]">{counted} of {totalLines} lines counted</span>
              <span className="text-[#8095AE]">{pending} pending</span>
            </div>
          </div>
        </div>

        <OpsCard bodyClassName="">
          <div className="flex flex-col gap-2 px-4 pt-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#155DFC]">
                <Barcode size={14} />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8095AE]">
                Scan product
              </span>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] text-[#475569]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#009966]" />
              Scanner Ready (Auto-detect)
            </span>
          </div>
          <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-5">
            <div className="relative flex-1">
              <ScanLine size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={scanValue}
                onChange={(event) => setScanValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && scanValue.trim()) {
                    toast.success(`Barcode ${scanValue} scanned`)
                    setScanValue('')
                  }
                }}
                placeholder="8901234567890"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-20 font-mono text-xs text-[#334155] placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9.5px] font-medium text-[#8095AE]">
                ENTER ↵
              </span>
            </div>
            <button
              type="button"
              onClick={() => toast('Import a product list to add found items')}
              className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
            >
              <Upload size={13} /> Import Product
            </button>
            <button
              type="button"
              onClick={() => {
                setScanValue('')
                setSearch('')
              }}
              className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
            >
              <X size={13} /> Clear
            </button>
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all' as Filter, label: 'All', count: totalLines },
                { key: 'not-counted' as Filter, label: 'Not counted', count: pending },
                { key: 'counted' as Filter, label: 'Counted', count: counted },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition ${
                    filter === tab.key
                      ? 'bg-white text-[#155DFC] shadow-sm ring-1 ring-slate-200'
                      : 'text-[#64748B] hover:bg-white/70'
                  }`}
                >
                  <span className={filter === tab.key ? 'h-1.5 w-1.5 rounded-full bg-[#155DFC]' : 'hidden'} />
                  {tab.label}
                  <span className="text-[#8095AE]">{tab.count}</span>
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search bin or product..."
                className="h-7 w-56 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] text-[#334155] placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    {
                      key: String(Date.now()),
                      bin: 'A2-R02-B03',
                      product: 'New found item',
                      sku: 'ADJ-FOUND',
                      batch: 'Not tracked',
                      expiry: '—',
                      uom: 'PCS',
                      countedQty: null,
                      addedDuringCount: true,
                    },
                  ])
                }
                className="flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-[#334155] hover:bg-slate-50"
              >
                + Add found item
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-[10px] uppercase tracking-[0.07em] text-[#64748B]">
                  {['Bin', 'Product', 'Batch · Expiry', 'UOM', 'Counted Qty', 'Counted By', 'Note'].map(
                    (head) => (
                      <th key={head} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((line) => {
                  const isCounted = line.countedQty !== null && line.countedQty !== undefined
                  return (
                    <tr key={line.key} className="border-b border-slate-100 align-top">
                      <td className="px-3 py-3">
                        <span className="rounded bg-[#EFF6FF] px-2 py-1 text-[10.5px] font-semibold text-[#155DFC]">
                          {line.bin}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-[#0F2A66]">{line.product}</p>
                        {line.addedDuringCount && (
                          <span className="mt-1 inline-block rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#155DFC]">
                            Added during count
                          </span>
                        )}
                        <p className="mt-0.5 font-mono text-[10px] text-[#8095AE]">{line.sku}</p>
                      </td>
                      <td className="px-3 py-3">
                        <p className={`text-[11px] ${line.batch === 'Not tracked' ? 'italic text-[#8095AE]' : 'font-semibold text-[#0F2A66]'}`}>
                          {line.batch}
                        </p>
                        <p className="text-[10px] text-[#8095AE]">
                          {line.expiry === '—' ? '' : `Exp: ${line.expiry}`}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-[#475569]">{line.uom}</td>
                      <td className="px-3 py-3">
                        {isCounted ? (
                          <input
                            type="number"
                            min={0}
                            value={line.countedQty ?? ''}
                            onChange={(event) =>
                              updateLine(line.key, {
                                countedQty:
                                  event.target.value === '' ? null : Number(event.target.value),
                              })
                            }
                            className="h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] font-semibold text-[#0F2A66] focus:border-[#155DFC] focus:outline-none"
                          />
                        ) : (
                          <input
                            placeholder="Scan to count"
                            onKeyDown={(event) => {
                              if (event.key === 'Enter' && event.currentTarget.value !== '') {
                                updateLine(line.key, {
                                  countedQty: Number(event.currentTarget.value),
                                })
                              }
                            }}
                            className="h-8 w-28 rounded-md border border-slate-200 bg-white px-2 text-[11px] text-[#334155] placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none"
                          />
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Select
                          size="small"
                          placeholder=""
                          options={COUNTERS.map((c) => ({ label: c, value: c }))}
                          style={{ width: 132 }}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <Select
                          size="small"
                          allowClear
                          placeholder=""
                          value={notes[line.key]}
                          options={NOTE_OPTIONS.map((note) => ({ label: note, value: note }))}
                          onChange={(value) => setNotes((prev) => ({ ...prev, [line.key]: value ?? '' }))}
                          style={{ width: 170 }}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-100 px-4 py-2.5 text-[11px] sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span className="flex items-center gap-1.5 text-[#64748B]">
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-slate-300 text-[9px]">
                i
              </span>
              Showing {filtered.length} of {pending} lines not counted — sorted by bin so counters
              walk the aisle in order.
            </span>
            <span className="font-medium text-[#C2410C]">
              ! Enter 0 for an empty bin. Blank lines block submit.
            </span>
          </div>
        </OpsCard>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => toast.success('Count sheet saved as draft')}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => {
              const blanks = lines.filter((line) => line.countedQty === null).length
              if (blanks > 0) {
                toast.error(`${blanks} lines still blank — count or enter 0`)
                return
              }
              toast.success('Count posted — variances sent for approval')
              navigate('/inventory/inventory-operations/stock-count')
            }}
            className="h-8 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
          >
            Post
          </button>
        </div>
        {id && <p className="sr-only">Count {id} · {formatINR(0)}</p>}
      </div>
    </div>
  )
}
