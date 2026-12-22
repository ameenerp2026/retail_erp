import { useState } from 'react'
import { AlertTriangle, ClipboardList, Loader2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { utilitiesService } from '@/services/utilitiesService'
import type { CreateEWayBillPayload, EWayBillCreateResult } from '@/types/EwayBill'
import { getApiErrorMessage } from '@/utils/apiError'
import { formatDate } from '@/utils/dateFormat'
import DraftDocument, { type DraftDocumentSpec } from '../components/Documents/DraftDocument'

// The server checks the date against India time, so the form does too
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

const SUPPLY_TYPE_LABELS: Record<string, string> = {
  b2b: 'Business to Business',
  b2c: 'Business to Consumer',
  d2c: 'Direct to Consumer',
}

function toDraftSpec(bill: EWayBillCreateResult, transportModeLabel: string): DraftDocumentSpec {
  return {
    title: 'E-Way Bill',
    documentNumber: bill.documentNumber,
    notice:
      'It has not been sent to the e-way bill portal, so it has no EWB number. Generate the e-way bill on the government portal before you move the goods.',
    sections: [
      {
        title: 'SHIPMENT DETAILS',
        fields: [
          { label: 'Document Date', value: formatDate(bill.documentDate) },
          { label: 'Supply Type', value: SUPPLY_TYPE_LABELS[bill.supplyType] ?? bill.supplyType },
          { label: 'HSN Code', value: bill.hsnCode },
        ],
      },
      {
        title: 'ENTITY DETAILS',
        fields: [
          { label: 'From GSTIN', value: bill.seller.gstin },
          { label: 'To GSTIN', value: bill.toGstin },
          { label: 'Buyer', value: bill.toLegalName ?? '—' },
          { label: 'From City', value: bill.fromCity ?? '—' },
          { label: 'To City', value: bill.toCity ?? '—' },
        ],
      },
      {
        title: 'LOGISTICS & TRANSPORT',
        fields: [
          { label: 'Mode', value: transportModeLabel },
          { label: 'Vehicle Number', value: bill.vehicleNumber },
          { label: 'Distance', value: `${bill.distanceKm} km` },
          { label: 'Estimated Validity', value: `Until ${formatDate(bill.validUntil)}` },
        ],
      },
    ],
    totalLabel: 'Taxable Value',
    totalValue: Number(bill.taxableValue),
  }
}

export default function EWayBillPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['e-way-bill-form-options'],
    queryFn: utilitiesService.getEWayBillFormOptions,
  })

  const [transactionType, setTransactionType] = useState('')
  const [supplyType, setSupplyType] = useState('')
  const [documentDate, setDocumentDate] = useState(TODAY)
  const [sellerGstProfileId, setSellerGstProfileId] = useState('')
  const [fromPin, setFromPin] = useState('')
  const [fromCity, setFromCity] = useState('')
  const [toGstin, setToGstin] = useState('')
  const [toLegalName, setToLegalName] = useState('')
  const [toPin, setToPin] = useState('')
  const [toCity, setToCity] = useState('')
  const [hsnCode, setHsnCode] = useState('')
  const [taxableValue, setTaxableValue] = useState('')
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [transportMode, setTransportMode] = useState('')
  const [distanceKm, setDistanceKm] = useState('')

  const [isSaving, setIsSaving] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [result, setResult] = useState<DraftDocumentSpec | null>(null)

  function resetForm() {
    setTransactionType('')
    setSupplyType('')
    setDocumentDate(TODAY)
    setSellerGstProfileId('')
    setFromPin('')
    setFromCity('')
    setToGstin('')
    setToLegalName('')
    setToPin('')
    setToCity('')
    setHsnCode('')
    setTaxableValue('')
    setVehicleNumber('')
    setTransportMode('')
    setDistanceKm('')
    setResult(null)
  }

  async function handleSubmit() {
    setSubmitError(null)

    const taxableValueNum = Number(taxableValue)
    const distanceKmNum = Number(distanceKm)

    if (
      !transactionType ||
      !supplyType ||
      !documentDate ||
      !sellerGstProfileId ||
      !toGstin ||
      !hsnCode ||
      !taxableValue ||
      Number.isNaN(taxableValueNum) ||
      taxableValueNum <= 0 ||
      !vehicleNumber ||
      !transportMode ||
      !distanceKm ||
      !Number.isInteger(distanceKmNum) ||
      distanceKmNum <= 0
    ) {
      setSubmitError('Please fill in all required fields with valid values.')
      return
    }
    if (!data) return

    const payload: CreateEWayBillPayload = {
      transactionType: transactionType as CreateEWayBillPayload['transactionType'],
      supplyType: supplyType as CreateEWayBillPayload['supplyType'],
      documentDate,
      sellerGstProfileId: Number(sellerGstProfileId),
      fromPin: fromPin || undefined,
      fromCity: fromCity || undefined,
      toGstin,
      toLegalName: toLegalName || undefined,
      toPin: toPin || undefined,
      toCity: toCity || undefined,
      hsnCode,
      taxableValue: taxableValueNum,
      vehicleNumber,
      transportMode: transportMode as CreateEWayBillPayload['transportMode'],
      distanceKm: distanceKmNum,
    }

    setIsSaving(true)
    try {
      const bill = await utilitiesService.createEWayBill(payload)
      const label = data.transportModes.find((m) => m.value === transportMode)?.label ?? transportMode
      setResult(toDraftSpec(bill, label))
    } catch (cause) {
      setSubmitError(getApiErrorMessage(cause, 'Could not save the e-way bill. Please try again.'))
    } finally {
      setIsSaving(false)
    }
  }

  if (error) {
    return (
      <div role="alert" className="page-shell text-sm text-red-600">
        {getApiErrorMessage(error, 'Could not load this form. Please try again.')}
      </div>
    )
  }

  if (isLoading || !data) {
    return <div className="page-shell text-sm text-slate-500">Loading...</div>
  }

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1 className="page-title">E-Way Bill Drafts</h1>
          <p className="page-subtitle">Prepare transport details for the government e-way bill portal</p>
        </div>
      </div>

      {result ? (
        <DraftDocument spec={result} onNew={resetForm} />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
          <div className="section-card">
            <h2 className="section-title mb-4">Bill Details</h2>

              <>
                {submitError && (
                  <div role="alert" className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-xs text-red-600">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Transaction Type *</span>
                    <select
                      value={transactionType}
                      onChange={(e) => setTransactionType(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    >
                      <option value="">Select type</option>
                      <option value="outward">Outward</option>
                      <option value="inward">Inward</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Supply Type *</span>
                    <select
                      value={supplyType}
                      onChange={(e) => setSupplyType(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    >
                      <option value="">Select type</option>
                      <option value="b2b">Business to Business</option>
                      <option value="b2c">Business to Consumer</option>
                      <option value="d2c">Direct to Consumer</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Document Number</span>
                    <input
                      type="text"
                      disabled
                      value="Auto-generated on save"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-100 px-3 text-sm text-slate-400 outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Document Date *</span>
                    <input
                      type="date"
                      value={documentDate}
                      max={TODAY}
                      onChange={(e) => setDocumentDate(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">From GSTIN *</span>
                    <select
                      value={sellerGstProfileId}
                      onChange={(e) => setSellerGstProfileId(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    >
                      <option value="">Select GSTIN</option>
                      {data.sellerGstProfiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">To GSTIN *</span>
                    <input
                      type="text"
                      value={toGstin}
                      onChange={(e) => setToGstin(e.target.value.toUpperCase())}
                      placeholder={supplyType && supplyType !== 'b2b' ? 'GSTIN, or URP if unregistered' : '07AABCS1429B1ZC'}
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Buyer Name</span>
                    <input
                      type="text"
                      value={toLegalName}
                      onChange={(e) => setToLegalName(e.target.value)}
                      placeholder="Legal name of the buyer"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">From PIN</span>
                    <input
                      type="text"
                      value={fromPin}
                      onChange={(e) => setFromPin(e.target.value)}
                      placeholder="400051"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">To PIN</span>
                    <input
                      type="text"
                      value={toPin}
                      onChange={(e) => setToPin(e.target.value)}
                      placeholder="110001"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">From City</span>
                    <input
                      type="text"
                      value={fromCity}
                      onChange={(e) => setFromCity(e.target.value)}
                      placeholder="Chennai"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">To City</span>
                    <input
                      type="text"
                      value={toCity}
                      onChange={(e) => setToCity(e.target.value)}
                      placeholder="Bangalore"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Item HSN Code *</span>
                    <select
                      value={hsnCode}
                      onChange={(e) => setHsnCode(e.target.value)}
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    >
                      <option value="">Select HSN code</option>
                      {data.hsnCodes.map((h) => (
                        <option key={h.id} value={h.code}>
                          {h.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Taxable Value (₹) *</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={taxableValue}
                      onChange={(e) => setTaxableValue(e.target.value)}
                      placeholder="105932.20"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-400">Distance (km) *</span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(e.target.value)}
                      placeholder="250"
                      className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                    />
                  </label>
                </div>

                <div className="mt-4">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-400">Mode of Transport *</span>
                  <div className="flex flex-wrap gap-2">
                    {data.transportModes.map((mode) => (
                      <button
                        key={mode.value}
                        type="button"
                        onClick={() => setTransportMode(mode.value)}
                        className={`h-10 rounded-[14px] px-4 text-xs font-semibold transition ${
                          transportMode === mode.value
                            ? 'bg-[linear-gradient(#093055,#043793)] text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="mt-4 block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-400">Vehicle Number *</span>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                    placeholder="MH-01-AB-1234"
                    className="h-10 w-full rounded-[10px] border border-slate-200 bg-slate-50 px-3 text-sm outline-none placeholder:text-slate-400/70 focus:border-[#043793]/40 focus:ring-2 focus:ring-[#043793]/10"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSaving}
                  className="mt-6 flex h-10 w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(#093055,#043793)] text-sm font-semibold text-white disabled:opacity-60"
                >
                  {isSaving && <Loader2 size={14} className="animate-spin" />}
                  {isSaving ? 'Saving...' : 'Save Draft'}
                </button>
              </>
          </div>

          <div className="space-y-4">
            <div className="section-card">
              <div className="mb-3 flex items-center gap-2">
                <ClipboardList size={14} className="text-[#043793]" />
                <h3 className="text-xs font-bold text-[#043793]">Validity Rules</h3>
              </div>
              <div className="space-y-1">
                {data.validityRules.map((rule) => (
                  <div key={rule.id} className="flex items-center justify-between py-1.5 text-xs">
                    <span className="text-slate-400">{rule.distance}</span>
                    <span className="font-semibold text-slate-700">{rule.validity}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[rgba(245,158,11,0.15)] bg-[rgba(245,158,11,0.06)] p-4">
              <div className="flex items-start gap-2">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-500" />
                <div>
                  <p className="text-xs font-bold text-amber-500">Compliance Notice</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{data.complianceNotice}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
