import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Select } from 'antd'
import toast from 'react-hot-toast'
import { Lock } from 'lucide-react'
import Drawer from '@/components/shared/Drawer'
import { OpsNotice } from '../shared/OpsUI'

const WAREHOUSES = [
  { label: 'Mumbai Central (MUM-CNTRL)', value: 'Mumbai Central' },
  { label: 'Delhi North (DEL-NORTH)', value: 'Delhi North' },
  { label: 'Bengaluru Main (MUM-CNTRL)', value: 'Bengaluru Main' },
  { label: 'Pune West (PNE-WEST)', value: 'Pune West' },
]

const AISLES = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2']
const FROZEN_AISLES = ['A1', 'A2', 'A3', 'A4']

type Scope = 'full' | 'aisles'

export default function NewStockCountDrawer({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [warehouse, setWarehouse] = useState<string | undefined>()
  const [countDate, setCountDate] = useState('')
  const [scope, setScope] = useState<Scope>('aisles')
  const [aisles, setAisles] = useState<string[]>(['B1'])

  const toggleAisle = (aisle: string) => {
    if (FROZEN_AISLES.includes(aisle)) return
    setAisles((prev) =>
      prev.includes(aisle) ? prev.filter((item) => item !== aisle) : [...prev, aisle],
    )
  }

  const startCount = () => {
    if (!warehouse) {
      toast.error('Select a warehouse to count')
      return
    }
    if (scope === 'aisles' && aisles.length === 0) {
      toast.error('Pick at least one aisle')
      return
    }
    toast.success('Count created — scope frozen for counting')
    onClose()
    navigate('/inventory/inventory-operations/stock-count')
  }

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title="New Stock Count" size="lg" raw>
      <div className="flex h-full flex-col bg-white">
        <div className="flex items-start justify-between px-6 pb-3 pt-5">
          <div>
            <h2 className="text-[19px] font-bold leading-tight text-[#0F2A66]">New Stock Count</h2>
            <p className="mt-1 text-[12px] text-[#8095AE]">
              Choose what to count. The system builds the count sheet from stock in that scope.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">
                Warehouse <span className="text-[#E7000B]">*</span>
              </span>
              <Select
                size="small"
                placeholder="Select dropdown"
                value={warehouse}
                options={WAREHOUSES}
                onChange={setWarehouse}
                style={{ width: '100%' }}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-medium text-[#475569]">Count date</span>
              <input
                type="date"
                value={countDate}
                onChange={(event) => setCountDate(event.target.value)}
                className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-[#334155] focus:border-[#155DFC] focus:outline-none"
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-[11px] font-medium text-[#475569]">
              What to count <span className="text-[#E7000B]">*</span>
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { key: 'full' as Scope, title: 'Full warehouse', note: 'Every bin. Freezes the whole warehouse' },
                { key: 'aisles' as Scope, title: 'Aisles', note: 'One or more aisles. Freezes only those aisles' },
              ].map((option) => {
                const active = scope === option.key
                return (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setScope(option.key)}
                    className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left transition ${
                      active
                        ? 'border-[#155DFC] bg-[#F7FAFF] ring-1 ring-[#155DFC]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        active ? 'border-[#155DFC]' : 'border-slate-300'
                      }`}
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-[#155DFC]" />}
                    </span>
                    <span>
                      <span className="block text-xs font-semibold text-[#0F2A66]">{option.title}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-[#8095AE]">
                        {option.note}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {scope === 'aisles' && (
            <div>
              <p className="mb-2 text-[11px] font-medium text-[#475569]">
                Aisles <span className="text-[#E7000B]">*</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {AISLES.map((aisle) => {
                  const frozen = FROZEN_AISLES.includes(aisle)
                  const active = aisles.includes(aisle)
                  return (
                    <button
                      key={aisle}
                      type="button"
                      disabled={frozen}
                      onClick={() => toggleAisle(aisle)}
                      className={`h-8 rounded-full border px-3.5 text-[11.5px] font-medium transition ${
                        frozen
                          ? 'cursor-not-allowed border-dashed border-slate-200 bg-slate-50 text-slate-400'
                          : active
                            ? 'border-[#155DFC] bg-[#155DFC] text-white'
                            : 'border-slate-200 bg-white text-[#475569] hover:bg-slate-50'
                      }`}
                    >
                      {aisle}
                      {frozen && <span className="ml-1 text-[10px]">· frozen</span>}
                    </button>
                  )
                })}
              </div>
              <p className="mt-2 text-[11px] text-[#8095AE]">
                A1-A4 are already in count CNT/MUM/28-27/0019 and can't be picked.
              </p>
            </div>
          )}

          <div className="grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-200">
            {[
              { label: 'Lines on count sheet', value: 24 },
              { label: 'Products', value: 11 },
              { label: 'Bins', value: 8 },
            ].map((item) => (
              <div key={item.label} className="px-4 py-3">
                <p className="text-[11px] text-[#8095AE]">{item.label}</p>
                <p className="mt-0.5 text-xl font-bold text-[#0F2A66]">{item.value}</p>
              </div>
            ))}
          </div>

          <OpsNotice tone="warn">
            <span className="flex gap-1.5">
              <Lock size={13} className="mt-0.5 shrink-0" />
              <span>
                Starting the count freezes aisle {aisles.join(', ') || '—'} (8 bins). Picking,
                transfers, GRN putaway and adjustments that touch it are blocked until the count is
                submitted or cancelled. Run counts outside sales hours.
              </span>
            </span>
          </OpsNotice>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              toast.success('Count saved as draft')
              onClose()
            }}
            className="h-9 rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-[#334155] hover:bg-slate-50"
          >
            Save as Draft
          </button>
          <button
            type="button"
            onClick={startCount}
            className="h-9 rounded-lg bg-[#155DFC] px-4 text-xs font-medium text-white hover:bg-[#1048c7]"
          >
            Start Count &amp; Freeze
          </button>
        </div>
      </div>
    </Drawer>
  )
}
