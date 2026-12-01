import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Plus, Save, Trash2, Upload } from 'lucide-react'
import { Select } from 'antd'
import toast from 'react-hot-toast'
import type { OpeningStockLine } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { useQuery } from '@tanstack/react-query'
import { DetailHeader, OpsCard, OpsNotice } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

const WAREHOUSES = ['Mumbai Central', 'Delhi North', 'Bengaluru Main', 'Pune West', 'Hyderabad East', 'Chennai South']
const PRODUCTS = [
  { label: 'Samsung Galaxy A54 5G', value: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', uom: 'PCS', cost: 28500 },
  { label: 'Dove Body Wash 500ml', value: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', uom: 'BTL', cost: 185 },
  { label: 'Surf Excel 1kg', value: 'Surf Excel 1kg', sku: 'FMCG-HUL-SRF1KG', uom: 'PCS', cost: 245 },
  { label: 'Nike Air Max 270', value: 'Nike Air Max 270', sku: 'APP-NIK-AM270', uom: 'PCS', cost: 4200 },
]

const inputClass =
  'h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC] disabled:bg-slate-50 disabled:text-slate-400'

export default function EntryOpeningStock() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isNew = !id || id === 'new'
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-opening-stock-lines'],
    queryFn: inventoryOperationsService.getOpeningStockLines,
  })

  const [warehouse, setWarehouse] = useState('Mumbai Central')
  const [entryDate, setEntryDate] = useState('2026-11-04')
  const [lines, setLines] = useState<OpeningStockLine[]>(seedLines)
  const [savedLines, setSavedLines] = useState<OpeningStockLine[] | null>(null)

  const rows = savedLines ?? lines

  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, line) => ({
          qty: acc.qty + (Number(line.qty) || 0),
          value: acc.value + (Number(line.qty) || 0) * (Number(line.unitCost) || 0),
        }),
        { qty: 0, value: 0 },
      ),
    [rows],
  )

  const updateLine = (key: string, patch: Partial<OpeningStockLine>) => {
    setSavedLines(null)
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const addLine = () =>
    setLines((prev) => [
      ...prev,
      { key: String(Date.now()), product: '', sku: '', bin: '', batch: '', expiry: '', qty: 0, uom: 'PCS', unitCost: 0 },
    ])

  const removeLine = (key: string) => {
    setSavedLines(null)
    setLines((prev) => prev.filter((line) => line.key !== key))
  }

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/opening-stock"
        backLabel="Back to Opening Stock"
        title={isNew ? 'Entry OS Document' : 'Opening Stock Document'}
        subtitle="Record the stock you hold on day zero for a warehouse."
        actions={
          <button
            type="button"
            onClick={() => navigate('/inventory/inventory-operations/opening-stock')}
            className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            ← Back to Opening Stock
          </button>
        }
      />

      <div className="space-y-4">
        <OpsCard title="Document Details">
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2 xl:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Document No</span>
              <input className={inputClass} value="Auto-generated" disabled readOnly />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                Warehouse <span className="text-[#E7000B]">*</span>
              </span>
              <Select
                size="small"
                value={warehouse}
                options={WAREHOUSES.map((w) => ({ label: w, value: w }))}
                onChange={setWarehouse}
                style={{ width: '100%' }}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                Entry Date <span className="text-[#E7000B]">*</span>
              </span>
              <input
                type="date"
                className={inputClass}
                value={entryDate}
                onChange={(event) => setEntryDate(event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Reason</span>
              <input className={inputClass} placeholder="Migration / Go-live stock" />
            </label>
          </div>
        </OpsCard>

        <OpsCard
          title="Opening Stock Lines"
          subtitle="Enter quantity and cost per product. Batch values follow the product setup."
          actions={
            <>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
              >
                <Upload size={13} /> Import Lines
              </button>
              <button
                type="button"
                onClick={addLine}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-[#155DFC] px-3 text-xs font-medium text-white hover:bg-[#1048c7]"
              >
                <Plus size={13} /> Add Line
              </button>
            </>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-[10px] uppercase tracking-[0.07em] text-[#64748B]">
                  {['#', 'SKU / Product', 'Bin', 'Batch · Expiry', 'Qty', 'UOM', 'Unit Cost (₹)', 'Line Value (₹)', ''].map(
                    (head) => (
                      <th key={head} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                        {head}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((line, index) => (
                  <tr key={line.key} className="border-b border-slate-100 last:border-b-0">
                    <td className="px-3 py-2 text-[#8095AE]">{index + 1}</td>
                    <td className="px-3 py-2">
                      <Select
                        size="small"
                        showSearch
                        placeholder="Select product..."
                        value={line.product || undefined}
                        style={{ width: 210 }}
                        options={PRODUCTS.map((p) => ({ label: p.label, value: p.value }))}
                        onChange={(value) => {
                          const product = PRODUCTS.find((p) => p.value === value)
                          updateLine(line.key, {
                            product: value,
                            sku: product?.sku ?? '',
                            uom: product?.uom ?? 'PCS',
                            unitCost: product?.cost ?? 0,
                          })
                        }}
                      />
                      {line.sku && (
                        <p className="mt-1 font-mono text-[10px] text-[#8095AE]">{line.sku}</p>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={line.bin}
                        onChange={(event) => updateLine(line.key, { bin: event.target.value })}
                        placeholder="A1-R02-B05"
                        className={inputClass}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={line.batch}
                        onChange={(event) => updateLine(line.key, { batch: event.target.value })}
                        placeholder="Not tracked"
                        className={inputClass}
                      />
                      <input
                        value={line.expiry}
                        onChange={(event) => updateLine(line.key, { expiry: event.target.value })}
                        placeholder="Expiry"
                        className={`${inputClass} mt-1`}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={line.qty}
                        onChange={(event) => updateLine(line.key, { qty: Number(event.target.value) })}
                        className={inputClass}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        value={line.uom}
                        onChange={(event) => updateLine(line.key, { uom: event.target.value })}
                        className={inputClass}
                      />
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={line.unitCost}
                        onChange={(event) =>
                          updateLine(line.key, { unitCost: Number(event.target.value) })
                        }
                        className={inputClass}
                      />
                    </td>
                    <td className="px-3 py-2 font-semibold tabular-nums text-[#0F2A66]">
                      {formatINR((Number(line.qty) || 0) * (Number(line.unitCost) || 0))}
                    </td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        aria-label="Remove line"
                        onClick={() => removeLine(line.key)}
                        className="text-slate-400 hover:text-[#E7000B]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 text-xs sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[#64748B]">
              {rows.length} lines · {rows.length} products
            </span>
            <div className="flex flex-wrap items-center gap-6">
              <span className="text-[#64748B]">
                Total Qty <span className="ml-1 font-semibold text-[#0F2A66]">{totals.qty}</span>
              </span>
              <span className="text-[#64748B]">
                Total Value{' '}
                <span className="ml-1 font-bold text-[#0F2A66]">{formatINR(totals.value)}</span>
              </span>
            </div>
          </div>
        </OpsCard>

        <OpsNotice>
          Opening stock posts directly to the inventory ledger and cannot be edited after the period
          closes — later corrections go through Stock Adjustment.
        </OpsNotice>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate('/inventory/inventory-operations/opening-stock')}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => toast.success('Opening stock saved as draft')}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            <Save size={13} /> Save as Draft
          </button>
          <button
            type="button"
            onClick={() => {
              if (rows.some((line) => !line.product)) {
                toast.error('Select a product on every line')
                return
              }
              toast.success('Opening stock posted')
              navigate('/inventory/inventory-operations/opening-stock')
            }}
            className="h-8 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
          >
            Post
          </button>
        </div>
      </div>
    </div>
  )
}
