import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, ChevronLeft, Copy, Plus, Save, ScanBarcode, Tags, Upload } from 'lucide-react'
import { Select } from 'antd'
import toast from 'react-hot-toast'
import { useQuery } from '@tanstack/react-query'
import type { AdjustmentLine } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { DetailHeader, OpsCard, OpsNotice, OpsStatCard, OpsStatRow } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

const WAREHOUSES = ['Mumbai Central', 'Delhi North', 'Bengaluru Main', 'Pune West', 'Hyderabad East']
const PRODUCTS = [
  { label: 'Dove Body Wash 500ml', value: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', uom: 'BTL', cost: 120 },
  { label: 'Dell Latitude 5440', value: 'Dell Latitude 5440', sku: 'IT-DEL-L5440', uom: 'PCS', cost: 68000 },
  { label: 'Samsung Galaxy A54 5G', value: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', uom: 'PCS', cost: 28500 },
  { label: 'Surf Excel 1kg', value: 'Surf Excel 1kg', sku: 'FMCG-HUL-SRF1KG', uom: 'PCS', cost: 245 },
]
const REASONS = ['Damaged', 'Found', 'Expired', 'Theft', 'Sample', 'Multiple']
const BINS = ['A-01', 'A-02', 'B-12', 'A2-R01-B04', 'A3-R01-B02']

const cellInput =
  'h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-[11.5px] text-[#334155] focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC]'

export default function NewAdjustment() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-adjustment-lines'],
    queryFn: inventoryOperationsService.getAdjustmentLines,
  })

  const [warehouse, setWarehouse] = useState('Mumbai Central')
  const [date, setDate] = useState('2026-11-04')
  const [lines, setLines] = useState<AdjustmentLine[]>(seedLines)

  const stats = useMemo(() => {
    const filled = lines.filter((line) => line.product || line.qty)
    const qtyIn = lines
      .filter((line) => line.direction === 'Increase')
      .reduce((sum, line) => sum + (Number(line.qty) || 0), 0)
    const qtyOut = lines
      .filter((line) => line.direction === 'Decrease')
      .reduce((sum, line) => sum + (Number(line.qty) || 0), 0)
    return { lines: lines.length, products: filled.length, qtyIn, qtyOut }
  }, [lines])

  const updateLine = (key: string, patch: Partial<AdjustmentLine>) => {
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))
  }

  const addLine = () =>
    setLines((prev) => [
      ...prev,
      {
        key: String(Date.now()),
        product: '',
        sku: '',
        bin: '',
        batch: '',
        expiry: '',
        currentQty: 0,
        direction: 'Decrease',
        qty: 0,
        uom: '',
        reason: '',
        unitCost: 0,
      },
    ])

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/stock-adjustment"
        backLabel="Back to Stock Adjustment"
        title="New Stock Adjustment"
        subtitle="Adjust warehouse quantities with an audible reason."
        actions={
          <button
            type="button"
            onClick={() => navigate('/inventory/inventory-operations/stock-adjustment')}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            Cancel
          </button>
        }
      />

      <div className="space-y-4">
        <OpsCard>
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Adjustment No</span>
              <input
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-500"
                value="ADJ-2611-0005"
                disabled
                readOnly
              />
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
                Adjustment Date <span className="text-[#E7000B]">*</span>
              </span>
              <input
                type="date"
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] focus:border-[#155DFC] focus:outline-none"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
          </div>
        </OpsCard>

        <OpsStatRow cols={4}>
          <OpsStatCard label="Lines" value={stats.lines} icon={<Box size={15} />} />
          <OpsStatCard label="Products" value={stats.products} icon={<Tags size={15} />} />
          <OpsStatCard
            label="Qty In"
            value={<span className="text-[#009966]">+{stats.qtyIn}</span>}
            icon={<Plus size={15} />}
          />
          <OpsStatCard
            label="Qty Out"
            value={<span className="text-[#E7000B]">−{stats.qtyOut}</span>}
            icon={<Copy size={15} />}
          />
        </OpsStatRow>

        <OpsCard
          title="Adjustment Lines"
          subtitle="Use products and bins to calculate the resulting stock quantity."
          actions={
            <>
              <button
                type="button"
                onClick={addLine}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-[#155DFC] px-3 text-xs font-medium text-white hover:bg-[#1048c7]"
              >
                <Plus size={13} /> Add Line
              </button>
              <button
                type="button"
                className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
              >
                <Upload size={13} /> Import Lines
              </button>
            </>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1240px] text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-[10px] uppercase tracking-[0.07em] text-[#64748B]">
                  {[
                    '#',
                    'SKU / Product',
                    'Bin',
                    'Batch · Expiry',
                    'Current Qty',
                    'Direction',
                    'Qty',
                    'UOM',
                    'New Qty',
                    'Reason *',
                    'Unit Cost (₹)',
                    'Value (₹)',
                    'Scan',
                  ].map((head) => (
                    <th key={head} className="px-2.5 py-2.5 text-left font-semibold whitespace-nowrap">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => {
                  const newQty =
                    line.direction === 'Increase'
                      ? line.currentQty + (Number(line.qty) || 0)
                      : line.currentQty - (Number(line.qty) || 0)
                  const value =
                    (line.direction === 'Increase' ? 1 : -1) * (Number(line.qty) || 0) * line.unitCost
                  return (
                    <tr key={line.key} className="border-b border-slate-100 last:border-b-0 align-top">
                      <td className="px-2.5 py-2.5 text-[#8095AE]">{index + 1}</td>
                      <td className="px-2.5 py-2.5">
                        <Select
                          size="small"
                          showSearch
                          placeholder="Select product..."
                          value={line.product || undefined}
                          style={{ width: 190 }}
                          options={PRODUCTS.map((p) => ({ label: p.label, value: p.value }))}
                          onChange={(value) => {
                            const product = PRODUCTS.find((p) => p.value === value)
                            updateLine(line.key, {
                              product: value,
                              sku: product?.sku ?? '',
                              uom: product?.uom ?? '',
                              unitCost: product?.cost ?? 0,
                            })
                          }}
                        />
                        {line.sku && (
                          <p className="mt-1 font-mono text-[10px] text-[#8095AE]">{line.sku}</p>
                        )}
                      </td>
                      <td className="px-2.5 py-2.5">
                        <Select
                          size="small"
                          placeholder="Bin"
                          value={line.bin || undefined}
                          options={BINS.map((bin) => ({ label: bin, value: bin }))}
                          onChange={(value) => updateLine(line.key, { bin: value })}
                          style={{ width: 92 }}
                        />
                      </td>
                      <td className="px-2.5 py-2.5">
                        <p className="text-[11px] font-semibold text-[#0F2A66]">{line.batch || '—'}</p>
                        <p className="text-[10px] text-[#8095AE]">
                          {line.expiry ? `Exp: ${line.expiry}` : '—'}
                        </p>
                      </td>
                      <td className="px-2.5 py-2.5">
                        <span className="rounded bg-[#F1F5F9] px-2 py-1 tabular-nums text-[#475569]">
                          {line.currentQty}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5">
                        <Select
                          size="small"
                          value={line.direction}
                          options={['Decrease', 'Increase'].map((v) => ({ label: v, value: v }))}
                          onChange={(value) =>
                            updateLine(line.key, { direction: value as AdjustmentLine['direction'] })
                          }
                          style={{ width: 110 }}
                        />
                      </td>
                      <td className="px-2.5 py-2.5">
                        <input
                          type="number"
                          min={0}
                          value={line.qty}
                          onChange={(event) => updateLine(line.key, { qty: Number(event.target.value) })}
                          className={`${cellInput} w-16`}
                        />
                      </td>
                      <td className="px-2.5 py-2.5">
                        <input
                          value={line.uom}
                          onChange={(event) => updateLine(line.key, { uom: event.target.value })}
                          className={`${cellInput} w-14`}
                        />
                      </td>
                      <td className="px-2.5 py-2.5">
                        <span className="rounded bg-[#F1F5F9] px-2 py-1 font-semibold tabular-nums text-[#475569]">
                          {newQty}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5">
                        <Select
                          size="small"
                          placeholder="Reason"
                          value={line.reason || undefined}
                          options={REASONS.map((r) => ({ label: r, value: r }))}
                          onChange={(value) => updateLine(line.key, { reason: value })}
                          style={{ width: 110 }}
                        />
                      </td>
                      <td className="px-2.5 py-2.5">
                        <input
                          type="number"
                          min={0}
                          value={line.unitCost}
                          onChange={(event) =>
                            updateLine(line.key, { unitCost: Number(event.target.value) })
                          }
                          className={`${cellInput} w-24`}
                        />
                      </td>
                      <td
                        className={`px-2.5 py-2.5 font-semibold tabular-nums ${
                          value < 0 ? 'text-[#E7000B]' : 'text-[#009966]'
                        }`}
                      >
                        {value === 0 ? '—' : `${value < 0 ? '−' : '+'}${formatINR(Math.abs(value))}`}
                      </td>
                      <td className="px-2.5 py-2.5">
                        <button
                          type="button"
                          onClick={() => toast('Scan to add a serial — coming with the barcode service')}
                          className="flex items-center gap-1 rounded-md border border-[#DBEAFE] bg-[#EFF6FF] px-2 py-1 text-[10.5px] font-medium text-[#155DFC]"
                        >
                          <ScanBarcode size={12} /> 0
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#8095AE]">
            <span className="flex items-center gap-1">
              <ChevronLeft size={12} /> {lines.length} lines · horizontally scroll for more columns
            </span>
            <span>›</span>
          </div>
        </OpsCard>

        <OpsNotice>
          Adjustments above the configured value threshold need a second approver before stock moves.
          Once posted, changes go through a new adjustment.
        </OpsNotice>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => toast.success('Adjustment saved as draft')}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            <Save size={13} /> Save as Draft
          </button>
          <button
            type="button"
            onClick={() => {
              if (lines.some((line) => line.product && !line.reason)) {
                toast.error('Every filled line needs a reason')
                return
              }
              toast.success('Stock adjustment posted')
              navigate('/inventory/inventory-operations/stock-adjustment')
            }}
            className="h-8 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
          >
            Post
          </button>
        </div>
        {id && id !== 'new' && <p className="sr-only">Adjustment {id}</p>}
      </div>
    </div>
  )
}
