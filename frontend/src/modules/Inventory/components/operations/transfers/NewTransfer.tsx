import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box, ClipboardList, Plus, Save, ScanBarcode, Tags, Trash2, X } from 'lucide-react'
import { Select } from 'antd'
import toast from 'react-hot-toast'
import { useQuery } from '@tanstack/react-query'
import type { TransferLine } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { DetailHeader, OpsCard, OpsStatCard, OpsStatRow } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

const WAREHOUSES = [
  { label: 'Mumbai Central (MUM-CNTRL)', value: 'Mumbai Central' },
  { label: 'Pune West (PNE-WEST)', value: 'Pune West' },
  { label: 'Bhiwandi Depot', value: 'Bhiwandi Depot' },
  { label: 'Nagpur Hub', value: 'Nagpur Hub' },
]
const PRODUCTS = [
  { label: 'Samsung Galaxy A54 5G', value: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', cost: 28500 },
  { label: 'Dove Body Wash 500ml', value: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', cost: 185 },
  { label: 'ITC Aashirvaad Atta 5kg', value: 'ITC Aashirvaad Atta 5kg', sku: 'FMCG-ITC-AASH500', cost: 185 },
]

const cellInput =
  'h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[11.5px] text-[#334155] focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC]'

const STEPS = [
  { n: 1, title: 'Draft & Pick', note: 'Source prepares lines & validates serials' },
  { n: 2, title: 'In Transit', note: 'Leaves Mumbai Central via carrier' },
  { n: 3, title: 'Completed', note: 'Pune West receives & confirms inbound' },
]

export default function NewTransfer() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-transfer-lines'],
    queryFn: inventoryOperationsService.getTransferLines,
  })

  const [from, setFrom] = useState('Mumbai Central')
  const [to, setTo] = useState('Pune West')
  const [date, setDate] = useState('2026-10-31')
  const [reason, setReason] = useState('')
  const [lines, setLines] = useState<TransferLine[]>(seedLines)

  const updateLine = (key: string, patch: Partial<TransferLine>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const totals = useMemo(
    () =>
      lines.reduce(
        (acc, line) => ({
          qty: acc.qty + (Number(line.qty) || 0),
          value: acc.value + (Number(line.qty) || 0) * line.unitCost,
        }),
        { qty: 0, value: 0 },
      ),
    [lines],
  )

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/stock-transfer"
        backLabel="Back to Stock Transfer"
        title="New Transfer"
        subtitle="Move stock between warehouses with a validated pick and carrier trail."
      />

      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
            {STEPS.map((step) => {
              const active = step.n === 1
              return (
                <div key={step.n} className="flex items-start gap-2.5">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                      active ? 'bg-[#155DFC] text-white' : 'bg-[#EFF2F7] text-[#8095AE]'
                    }`}
                  >
                    {step.n}
                  </span>
                  <div>
                    <p className={`text-xs font-semibold ${active ? 'text-[#155DFC]' : 'text-[#475569]'}`}>
                      {step.title}
                    </p>
                    <p className="text-[10.5px] text-[#8095AE]">{step.note}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <OpsCard title={<span className="text-[11px] uppercase tracking-[0.08em]">Movement routing &amp; compliance details</span>}>
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2 xl:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                From warehouse / Store <span className="text-[#E7000B]">*</span>
              </span>
              <Select
                size="small"
                value={from}
                options={WAREHOUSES.map((w) => ({ label: w.label, value: w.value }))}
                onChange={setFrom}
                style={{ width: '100%' }}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                To warehouse / Store <span className="text-[#E7000B]">*</span>
              </span>
              <Select
                size="small"
                value={to}
                options={WAREHOUSES.map((w) => ({ label: w.label, value: w.value }))}
                onChange={setTo}
                style={{ width: '100%' }}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                Transfer date <span className="text-[#E7000B]">*</span>
              </span>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] focus:border-[#155DFC] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Transfer reason</span>
              <input
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Enter a reason"
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none"
              />
            </label>
          </div>
        </OpsCard>

        <OpsStatRow>
          <OpsStatCard label="Lines" value={lines.length} icon={<Box size={15} />} />
          <OpsStatCard
            label="Products"
            value={new Set(lines.map((line) => line.product)).size}
            icon={<Tags size={15} />}
          />
          <OpsStatCard label="Total Quantity" value={totals.qty} icon={<ClipboardList size={15} />} />
        </OpsStatRow>

        <OpsCard
          title="Transfer Line Items"
          subtitle={`Stock validation confirmed against ${from} active ledger`}
          actions={
            <>
              <button
                type="button"
                onClick={() => toast('Scan to add uses the barcode service')}
                className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
              >
                <ScanBarcode size={13} /> Scan to add
              </button>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    {
                      key: String(Date.now()),
                      product: '',
                      sku: '',
                      sourceBin: '',
                      batch: '',
                      expiry: '',
                      available: 0,
                      qty: 0,
                      uom: 'Pcs',
                      unitCost: 0,
                    },
                  ])
                }
                className="flex h-8 items-center gap-1.5 rounded-lg bg-[#155DFC] px-3 text-xs font-medium text-white hover:bg-[#1048c7]"
              >
                <Plus size={13} /> Add line
              </button>
            </>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-[10px] uppercase tracking-[0.07em] text-[#64748B]">
                  {[
                    '#',
                    'Product & SKU',
                    'Source bin',
                    'Batch · Expiry',
                    'Available',
                    'Transfer Qty',
                    'UOM',
                    'Unit Cost',
                    'Value',
                  ].map((head) => (
                    <th key={head} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                      {head}
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => (
                  <tr key={line.key} className="border-b border-slate-100 last:border-b-0 align-top">
                    <td className="px-3 py-3 text-[#8095AE]">{index + 1}</td>
                    <td className="px-3 py-3">
                      <Select
                        size="small"
                        showSearch
                        placeholder="Select product..."
                        value={line.product || undefined}
                        options={PRODUCTS.map((p) => ({ label: p.label, value: p.value }))}
                        style={{ width: 190 }}
                        onChange={(value) => {
                          const product = PRODUCTS.find((p) => p.value === value)
                          updateLine(line.key, {
                            product: value,
                            sku: product?.sku ?? '',
                            unitCost: product?.cost ?? 0,
                          })
                        }}
                      />
                      {line.sku && <p className="mt-1 font-mono text-[10px] text-[#8095AE]">{line.sku}</p>}
                    </td>
                    <td className="px-3 py-3">
                      <input
                        value={line.sourceBin}
                        onChange={(event) => updateLine(line.key, { sourceBin: event.target.value })}
                        className={`${cellInput} w-24`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-[11px] font-semibold text-[#0F2A66]">{line.batch || '—'}</p>
                      <p className="text-[10px] text-[#8095AE]">
                        {line.expiry ? `Exp: ${line.expiry}` : '—'}
                      </p>
                    </td>
                    <td className="px-3 py-3 tabular-nums text-[#475569]">{line.available}</td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        max={line.available}
                        value={line.qty}
                        onChange={(event) => updateLine(line.key, { qty: Number(event.target.value) })}
                        className={`${cellInput} w-20`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <Select
                        size="small"
                        value={line.uom}
                        options={['Pcs', 'BTL', 'PCS', 'KGS'].map((v) => ({ label: v, value: v }))}
                        onChange={(value) => updateLine(line.key, { uom: value })}
                        style={{ width: 74 }}
                      />
                    </td>
                    <td className="px-3 py-3 tabular-nums text-[#475569]">{formatINR(line.unitCost)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-[#0F2A66]">
                      {formatINR((Number(line.qty) || 0) * line.unitCost)}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        aria-label="Remove line"
                        onClick={() => setLines((prev) => prev.filter((l) => l.key !== line.key))}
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

          <div className="mt-3 flex items-center justify-end gap-3 border-t border-slate-100 pt-3">
            <span className="text-[10px] uppercase tracking-[0.07em] text-[#8095AE]">
              Consolidated value
            </span>
            <span className="text-sm font-bold text-[#0F2A66]">{formatINR(totals.value)}</span>
          </div>
        </OpsCard>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={() => navigate('/inventory/inventory-operations/stock-transfer')}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-medium text-[#C10007] hover:bg-[#FEE2E2]"
          >
            <X size={13} /> Cancel transfer
          </button>
          <button
            type="button"
            onClick={() => toast.success('Transfer saved as draft')}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            <Save size={13} /> Save draft
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                toast.success('Transfer order saved — pick list can be created')
                navigate('/inventory/inventory-operations/stock-transfer')
              }}
              className="h-8 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
            >
              Save transfer Order
            </button>
          </div>
        </div>
        <p className="text-right text-[11px] text-[#8095AE]">
          Once saved.{' '}
          <button type="button" className="font-medium text-[#155DFC] hover:underline">
            Create a Pick List
          </button>
        </p>
        {id && id !== 'new' && <p className="sr-only">Transfer {id}</p>}
      </div>
    </div>
  )
}
