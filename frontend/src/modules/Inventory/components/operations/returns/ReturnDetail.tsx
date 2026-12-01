import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Truck, X } from 'lucide-react'
import { DetailHeader, OpsCard, OpsStatCard, OpsStatRow } from '../shared/OpsUI'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { formatINR } from '@/modules/Inventory/utils/format'

export default function ReturnDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-receivable-lines'],
    queryFn: inventoryOperationsService.getReceivableLines,
  })
  const [lines] = useState(seedLines)

  const totals = useMemo(
    () =>
      lines.reduce(
        (acc, line) => ({
          dispatched: acc.dispatched + line.dispatched,
          received: acc.received + line.received,
          short: acc.short + line.short,
          damaged: acc.damaged + line.damaged,
        }),
        { dispatched: 0, received: 0, short: 0, damaged: 0 },
      ),
    [lines],
  )

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/stock-returns"
        backLabel="Back to Stock Returns"
        title="SRD 2611"
        subtitle="Pune West (WH- PN02) → Mumbai Central (WH-MB01) · Return raised 29-10-2026, 11:20 IST"
        actions={
          <>
            <button
              type="button"
              onClick={() => toast.error('Return cancelled')}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-medium text-[#C10007] hover:bg-[#FEE2E2]"
            >
              <X size={13} /> Cancel
            </button>
            <button
              type="button"
              onClick={() => toast.success('Progress saved')}
              className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
            >
              Save your Progress
            </button>
            <button
              type="button"
              onClick={() => {
                toast.success('Return request raised against the supplier')
                navigate('/inventory/inventory-operations/stock-returns')
              }}
              className="h-8 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
            >
              Return Request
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
                Return Date <span className="text-[#E7000B]">*</span>
              </span>
              <input
                type="date"
                defaultValue="2026-10-29"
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
          <OpsStatCard label="Received Good" value={totals.received} icon={<Truck size={15} />} />
          <OpsStatCard label="Received Short" value={totals.short} icon={<Truck size={15} />} />
          <OpsStatCard label="Received Damaged" value={totals.damaged} icon={<Truck size={15} />} />
        </OpsStatRow>

        <OpsCard bodyClassName="">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-xs">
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
                  ].map((head) => (
                    <th key={head} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => (
                  <tr key={line.key} className="border-b border-slate-100 last:border-b-0">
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
                    <td className="px-3 py-3 tabular-nums text-[#475569]">{line.received}</td>
                    <td className="px-3 py-3 tabular-nums text-[#C2410C]">{line.short}</td>
                    <td className="px-3 py-3 tabular-nums text-[#E7000B]">{line.damaged}</td>
                    <td className="px-3 py-3 tabular-nums text-[#475569]">{formatINR(line.unitCost)}</td>
                    <td className="px-3 py-3 font-semibold tabular-nums text-[#0F2A66]">
                      {formatINR(line.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </OpsCard>
        {id && <p className="sr-only">Return {id}</p>}
      </div>
    </div>
  )
}
