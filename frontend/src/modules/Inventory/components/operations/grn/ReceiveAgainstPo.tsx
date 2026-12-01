import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select } from 'antd'
import toast from 'react-hot-toast'
import { useQuery } from '@tanstack/react-query'
import type { GrnLine } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import { DetailHeader, OpsCard, OpsNotice } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

const fieldLabel = 'mb-1 block text-[11px] font-medium text-[#475569]'
const inputClass =
  'h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC] disabled:bg-slate-50 disabled:text-slate-500'

const PO_OPTIONS = [
  { label: 'PO-2501089', value: 'PO-2501089' },
  { label: 'PO-2501085', value: 'PO-2501085' },
  { label: 'PO-2501081', value: 'PO-2501081' },
  { label: 'PO-2501079', value: 'PO-2501079' },
]

const REJECT_REASONS = ['Damaged', 'Expired', 'Wrong item', 'Short supply']

export default function ReceiveAgainstPo() {
  const navigate = useNavigate()
  const { data: seedLines = [] } = useQuery({
    queryKey: ['inventory-operations-grn-lines'],
    queryFn: inventoryOperationsService.getGrnLines,
  })

  const [po, setPo] = useState('PO-2501089')
  const [grnDate, setGrnDate] = useState('2025-01-15')
  const [vehicleNo, setVehicleNo] = useState('TN 09 AB 1234')
  const [invoiceNo, setInvoiceNo] = useState('INV-SAM-1842')
  const [challanNo, setChallanNo] = useState('')
  const [lines, setLines] = useState<GrnLine[]>(seedLines)

  const updateLine = (key: string, patch: Partial<GrnLine>) =>
    setLines((prev) => prev.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const totals = useMemo(
    () =>
      lines.reduce(
        (acc, line) => {
          const received = Number(line.receivedQty) || 0
          const rejected = Number(line.rejectedQty) || 0
          const accepted = Math.max(received - rejected, 0)
          return {
            received: acc.received + received,
            rejected: acc.rejected + rejected,
            accepted: acc.accepted + accepted,
            acceptedValue: acc.acceptedValue + accepted * (Number(line.unitCost) || 0),
          }
        },
        { received: 0, rejected: 0, accepted: 0, acceptedValue: 0 },
      ),
    [lines],
  )

  return (
    <div>
      <DetailHeader
        backTo="/inventory/inventory-operations/grn"
        backLabel="Back to GRN List"
        title="Receive Against PO"
        subtitle="Receive quantities against an approved purchase order and post them to the warehouse."
        actions={
          <button
            type="button"
            onClick={() => navigate('/inventory/inventory-operations/grn')}
            className="flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            ← Back to GRN List
          </button>
        }
      />

      <div className="space-y-4">
        <OpsCard title="GRN Details">
          <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2 xl:grid-cols-4">
            <label className="block">
              <span className={fieldLabel}>GRN No</span>
              <input className={inputClass} value="Auto-generated" disabled readOnly />
            </label>
            <label className="block">
              <span className={fieldLabel}>
                Purchase Order <span className="text-[#E7000B]">*</span>
              </span>
              <div className="flex items-center gap-2">
                <Select
                  size="small"
                  value={po}
                  options={PO_OPTIONS}
                  onChange={setPo}
                  style={{ flex: 1 }}
                />
                <span className="shrink-0 rounded-md bg-[#ECFDF5] px-2 py-1 text-[10px] font-semibold text-[#007A55]">
                  Approved
                </span>
              </div>
            </label>
            <label className="block">
              <span className={fieldLabel}>Vendor</span>
              <input className={inputClass} value="Samsung India Pvt Ltd (VND-0042)" disabled readOnly />
            </label>
            <label className="block">
              <span className={fieldLabel}>Receiving Warehouse</span>
              <input className={inputClass} value="Mumbai Central" disabled readOnly />
            </label>
            <label className="block">
              <span className={fieldLabel}>
                GRN Date <span className="text-[#E7000B]">*</span>
              </span>
              <input
                type="date"
                className={inputClass}
                value={grnDate}
                onChange={(event) => setGrnDate(event.target.value)}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Vehicle No</span>
              <input
                className={inputClass}
                value={vehicleNo}
                onChange={(event) => setVehicleNo(event.target.value)}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Vendor Invoice No</span>
              <input
                className={inputClass}
                value={invoiceNo}
                onChange={(event) => setInvoiceNo(event.target.value)}
              />
            </label>
            <label className="block">
              <span className={fieldLabel}>Delivery Challan No</span>
              <input
                className={inputClass}
                placeholder="Enter DC number"
                value={challanNo}
                onChange={(event) => setChallanNo(event.target.value)}
              />
            </label>
          </div>
        </OpsCard>

        <OpsCard
          title={
            <span className="flex flex-wrap items-center gap-2">
              PO Line Items
              <span className="text-[11px] font-normal text-slate-500">
                Items are populated from selected purchase order
              </span>
              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                {po} · {lines.length} lines
              </span>
            </span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] text-xs">
              <thead>
                <tr className="border-y border-slate-200 bg-[#F8FAFC] text-[10px] uppercase tracking-[0.07em] text-[#64748B]">
                  {[
                    'SKU / Product',
                    'UOM',
                    'PO Qty',
                    'Pending',
                    'Received Qty',
                    'Rejected Qty',
                    'Reject Reason',
                    'Unit Cost (₹)',
                    'Line Value (₹)',
                    'Batch No',
                    'Expiry',
                  ].map((head) => (
                    <th key={head} className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => {
                  const accepted = Math.max((Number(line.receivedQty) || 0) - (Number(line.rejectedQty) || 0), 0)
                  return (
                    <tr key={line.key} className="border-b border-slate-100 last:border-b-0 align-top">
                      <td className="px-3 py-3">
                        <p className="font-semibold text-[#155DFC]">{line.product}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#8095AE]">{line.sku}</p>
                        {line.serial && (
                          <span className="mt-1 inline-block rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[9.5px] font-medium text-[#155DFC]">
                            Serial
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[#475569]">{line.uom}</td>
                      <td className="px-3 py-3">
                        <span className="rounded bg-[#F1F5F9] px-2 py-1 tabular-nums text-[#475569]">
                          {line.poQty}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded bg-[#F1F5F9] px-2 py-1 tabular-nums text-[#475569]">
                          {line.pending}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          max={line.pending}
                          value={line.receivedQty}
                          onChange={(event) =>
                            updateLine(line.key, { receivedQty: Number(event.target.value) })
                          }
                          className={`${inputClass} w-20`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          value={line.rejectedQty}
                          onChange={(event) =>
                            updateLine(line.key, { rejectedQty: Number(event.target.value) })
                          }
                          className={`${inputClass} w-20`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <Select
                          size="small"
                          allowClear
                          placeholder="—"
                          value={line.rejectReason || undefined}
                          options={REJECT_REASONS.map((reason) => ({ label: reason, value: reason }))}
                          onChange={(value) => updateLine(line.key, { rejectReason: value ?? '' })}
                          style={{ width: 130 }}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input className={`${inputClass} w-24`} value={line.unitCost} disabled readOnly />
                      </td>
                      <td className="px-3 py-3 font-semibold tabular-nums text-[#0F2A66]">
                        {formatINR(accepted * line.unitCost)}
                      </td>
                      <td className="px-3 py-3">
                        <input
                          value={line.batchNo}
                          onChange={(event) => updateLine(line.key, { batchNo: event.target.value })}
                          placeholder="—"
                          className={`${inputClass} w-24`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          value={line.expiry}
                          onChange={(event) => updateLine(line.key, { expiry: event.target.value })}
                          placeholder="—"
                          className={`${inputClass} w-28`}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-md">
              <OpsNotice>
                Received Qty cannot exceed pending. Rejected Qty = Received − Accepted. Line Value =
                Accepted × PO Unit Cost.
              </OpsNotice>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2 rounded-xl border border-slate-200 px-5 py-3 sm:grid-cols-4">
              {[
                { label: 'Received Qty', value: totals.received },
                { label: 'Accepted Qty', value: totals.accepted },
                { label: 'Rejected Qty', value: totals.rejected },
                { label: 'Accepted Value (₹)', value: formatINR(totals.acceptedValue) },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-[10px] uppercase tracking-wide text-[#8095AE]">{item.label}</p>
                  <p className="mt-0.5 text-sm font-bold tabular-nums text-[#0F2A66]">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </OpsCard>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => toast.error('GRN rejected — full rejection recorded')}
            className="h-8 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-medium text-[#C10007] hover:bg-[#FEE2E2]"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => toast.success('GRN saved as draft')}
            className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={() => {
              toast.success(`GRN posted — ${totals.accepted} units accepted`)
              navigate('/inventory/inventory-operations/grn')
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
