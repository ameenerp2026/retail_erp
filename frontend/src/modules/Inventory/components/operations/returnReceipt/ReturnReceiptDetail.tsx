import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Download, ScanBarcode, Truck, X } from 'lucide-react'
import { Select } from 'antd'
import toast from 'react-hot-toast'
import type { MovementLine } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { DetailHeader, OpsCard, OpsStatCard, OpsStatRow } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

const BIN_OPTIONS = ['A1-R02-B05', 'A2-R01-B04', 'A3-R01-B02', 'A4-R05-B01']

export default function ReturnReceiptDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-receivable-lines'],
    queryFn: inventoryOperationsService.getReceivableLines,
  })
  const [lines, setLines] = useState<MovementLine[]>(seedLines)

  const updateLine = (key: string, patch: Partial<MovementLine>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const totals = useMemo(
    () =>
      lines.reduce(
        (acc, line) => ({
          dispatched: acc.dispatched + line.dispatched,
          good: acc.good + (Number(line.received) || 0),
          short: acc.short + (Number(line.short) || 0),
          damagedQty: acc.damagedQty + (Number(line.damaged) || 0),
          damaged: acc.damaged + (Number(line.damaged) || 0) * line.unitCost,
          shortage: acc.shortage + (Number(line.short) || 0) * line.unitCost,
        }),
        { dispatched: 0, good: 0, short: 0, damagedQty: 0, damaged: 0, shortage: 0 },
      ),
    [lines],
  )

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/return-receipt"
        backLabel="Back to Return Receipt"
        title="RND 2611"
        subtitle="Pune West (WH- PN02) → Mumbai Central (WH-MB01) · Return received 28-10-2026, 17:15 IST"
        actions={
          <>
            <button
              type="button"
              className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
            >
              <Download size={13} /> Export
            </button>
            <button
              type="button"
              onClick={() => toast.error('Return receipt cancelled')}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-medium text-[#C10007] hover:bg-[#FEE2E2]"
            >
              <X size={13} /> Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                toast.success('Receipt saved as partially approved')
                navigate('/inventory/inventory-operations/return-receipt')
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
            >
              Partial Approved
            </button>
            <button
              type="button"
              onClick={() => {
                toast.success('Return receipt approved')
                navigate('/inventory/inventory-operations/return-receipt')
              }}
              className="h-8 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
            >
              Approve
            </button>
          </>
        }
      />

      <div className="space-y-4">
        <OpsCard>
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2 xl:grid-cols-4">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">TRF No</span>
              <div className="flex h-8 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-[#475569]">
                <span>MH01-CD-2210</span>
                <Truck size={13} className="text-slate-400" />
              </div>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Warehouse / store</span>
              <input
                disabled
                readOnly
                value="Apex Retail Store Pvt Ltd"
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-[#475569]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                Receipt Date <span className="text-[#E7000B]">*</span>
              </span>
              <input
                type="date"
                defaultValue="2026-11-04"
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] focus:border-[#155DFC] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Vehicle Number</span>
              <input
                defaultValue="TN18 E3546"
                className="h-8 w-full rounded-lg border border-[#DBEAFE] bg-[#F5F9FF] px-2.5 text-xs font-medium text-[#1D4ED8] focus:border-[#155DFC] focus:outline-none"
              />
            </label>
          </div>
        </OpsCard>

        <OpsStatRow cols={4}>
          <OpsStatCard label="Dispatched" value={totals.dispatched} icon={<Truck size={15} />} />
          <OpsStatCard label="Received Good" value={totals.good} icon={<Truck size={15} />} />
          <OpsStatCard label="Received Short" value={totals.short} icon={<Truck size={15} />} />
          <OpsStatCard label="Received Damaged" value={totals.damagedQty} icon={<Truck size={15} />} />
        </OpsStatRow>

        <OpsCard bodyClassName="">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-[10px] uppercase tracking-[0.07em] text-[#64748B]">
                  {[
                    '#',
                    'Product & SKU',
                    'Batch · Expiry',
                    'Dispatched',
                    'Received',
                    'Short',
                    'Damaged',
                    'Unit Cost',
                    'Value',
                    'Suggested Bin',
                    'Scan',
                  ].map((head) => (
                    <th key={head} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => (
                  <tr key={line.key} className="border-b border-slate-100 align-top">
                    <td className="px-3 py-3 text-[#8095AE]">{index + 1}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-[#0F2A66]">{line.product}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-[#8095AE]">{line.sku}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-[11px] font-semibold text-[#0F2A66]">{line.batch}</p>
                      <p className="text-[10px] text-[#8095AE]">
                        {line.expiry === '—' ? '—' : `Exp: ${line.expiry}`}
                      </p>
                    </td>
                    <td className="px-3 py-3 tabular-nums text-[#475569]">{line.dispatched}</td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        value={line.received}
                        onChange={(event) =>
                          updateLine(line.key, { received: Number(event.target.value) })
                        }
                        className="h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] text-[#334155] focus:border-[#155DFC] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        value={line.short}
                        onChange={(event) => updateLine(line.key, { short: Number(event.target.value) })}
                        className="h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] text-[#334155] focus:border-[#155DFC] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        min={0}
                        value={line.damaged}
                        onChange={(event) =>
                          updateLine(line.key, { damaged: Number(event.target.value) })
                        }
                        className="h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] text-[#334155] focus:border-[#155DFC] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-3 tabular-nums text-[#475569]">{formatINR(line.unitCost)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-[#0F2A66]">
                      {formatINR(line.value)}
                    </td>
                    <td className="px-3 py-3">
                      <Select
                        size="small"
                        value={line.suggestedBin}
                        options={BIN_OPTIONS.map((bin) => ({ label: bin, value: bin }))}
                        onChange={(value) => updateLine(line.key, { suggestedBin: value })}
                        style={{ width: 122 }}
                      />
                      <span className="mt-1 inline-block rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[9.5px] font-medium text-[#007A55]">
                        Suggested
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toast('Scanning uses the barcode service')}
                        className="flex items-center gap-1 rounded-md border border-[#DBEAFE] bg-[#EFF6FF] px-2 py-1 text-[10.5px] font-medium text-[#155DFC]"
                      >
                        <ScanBarcode size={12} /> 0/{line.dispatched}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-[11px] sm:flex-row sm:items-center sm:justify-end sm:gap-8">
            <span className="text-[#64748B]">
              TOTAL DAMAGED: <span className="font-bold text-[#E7000B]">{formatINR(totals.damaged)}</span>
            </span>
            <span className="text-[#64748B]">
              TOTAL SHORTAGE (LOSS):{' '}
              <span className="font-bold text-[#C2410C]">{formatINR(totals.shortage)}</span>
            </span>
            <span className="font-medium text-[#0F2A66]">
              COMBINED DISCREPANCY:{' '}
              <span className="font-bold">{formatINR(totals.damaged + totals.shortage)}</span>
            </span>
          </div>
        </OpsCard>
        {id && <p className="sr-only">Return receipt {id}</p>}
      </div>
    </div>
  )
}
