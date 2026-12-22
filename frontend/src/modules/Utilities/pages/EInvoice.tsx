import { useState } from 'react'
import { Receipt, Loader2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { utilitiesService } from '@/services/utilitiesService'
import type { CreateEInvoicePayload, EInvoiceCreateResult } from '@/types/Einvoice'
import { getApiErrorMessage } from '@/utils/apiError'
import { formatDate } from '@/utils/dateFormat'
import { formatRupees } from '@/utils/formatRupees'
import DraftDocument, { type DraftDocumentSpec } from '../components/Documents/DraftDocument'

// The server checks the date against India time, so the form does too
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

/** Amounts come from the saved invoice: the server sets the tax rates. */
function toDraftSpec(invoice: EInvoiceCreateResult, supplyTypeLabel: string): DraftDocumentSpec {
  const totals = { taxable: 0, cgst: 0, sgst: 0, igst: 0 }
  for (const item of invoice.items) {
    const taxable = Number(item.taxableValue)
    totals.taxable += taxable
    totals.cgst += (taxable * Number(item.cgstRate)) / 100
    totals.sgst += (taxable * Number(item.sgstRate)) / 100
    totals.igst += (taxable * Number(item.igstRate)) / 100
  }
  const round = (value: number) => Math.round(value * 100) / 100
  const taxes = [
    { label: 'CGST', value: round(totals.cgst) },
    { label: 'SGST', value: round(totals.sgst) },
    { label: 'IGST', value: round(totals.igst) },
  ].filter((tax) => tax.value > 0)

  return {
    title: 'E-Invoice',
    documentNumber: invoice.documentNumber,
    notice:
      'It has not been sent to the GST portal, so it has no IRN or QR code. Register it on the government portal before you issue it.',
    sections: [
      {
        title: 'INVOICE DETAILS',
        fields: [
          { label: 'Document Date', value: formatDate(invoice.documentDate) },
          { label: 'Supply Type', value: supplyTypeLabel },
          { label: 'HSN Code', value: invoice.items.map((item) => item.hsnCode).join(', ') },
        ],
      },
      {
        title: 'ENTITY DETAILS',
        fields: [
          { label: 'From GSTIN', value: invoice.seller.gstin },
          { label: 'To GSTIN', value: invoice.toGstin },
          { label: 'Buyer', value: invoice.toLegalName ?? '—' },
          { label: 'From City', value: invoice.fromCity ?? '—' },
          { label: 'To City', value: invoice.toCity ?? '—' },
        ],
      },
      {
        title: 'FINANCIALS',
        fields: [
          { label: 'Taxable Value', value: formatRupees(totals.taxable) },
          ...taxes.map((tax) => ({ label: tax.label, value: formatRupees(tax.value) })),
        ],
      },
    ],
    totalLabel: 'Grand Total',
    totalValue: round(totals.taxable) + taxes.reduce((sum, tax) => sum + tax.value, 0),
  }
}

export default function EInvoicePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['e-invoice-form-options'],
    queryFn: utilitiesService.getEInvoiceFormOptions,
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
    setResult(null)
  }

  async function handleSubmit() {
    setSubmitError(null)

    const taxableValueNum = Number(taxableValue)
    if (
      !transactionType ||
      !supplyType ||
      !documentDate ||
      !sellerGstProfileId ||
      !toGstin ||
      !hsnCode ||
      !taxableValue ||
      Number.isNaN(taxableValueNum) ||
      taxableValueNum <= 0
    ) {
      setSubmitError('Please fill in all required fields with valid values.')
      return
    }
    if (!data) return

    const payload: CreateEInvoicePayload = {
      transactionType: transactionType as CreateEInvoicePayload['transactionType'],
      supplyType: supplyType as CreateEInvoicePayload['supplyType'],
      documentDate,
      sellerGstProfileId: Number(sellerGstProfileId),
      fromPin: fromPin || undefined,
      fromCity: fromCity || undefined,
      toGstin,
      toLegalName: toLegalName || undefined,
      toPin: toPin || undefined,
      toCity: toCity || undefined,
      items: [{ hsnCode, taxableValue: taxableValueNum }],
    }

    setIsSaving(true)
    try {
      const invoice = await utilitiesService.createEInvoice(payload)
      const label = data.supplyTypes.find((s) => s.value === supplyType)?.label ?? supplyType
      setResult(toDraftSpec(invoice, label))
    } catch (cause) {
      setSubmitError(getApiErrorMessage(cause, 'Could not save the invoice. Please try again.'))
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
          <h1 className="page-title">E-Invoice Drafts</h1>
          <p className="page-subtitle">Prepare invoice details for registration on the GST portal</p>
        </div>
      </div>

      {result ? (
        <DraftDocument spec={result} onNew={resetForm} />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
          <div className="section-card">
            <h2 className="section-title mb-4">Invoice Details</h2>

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
                      {data.transactionTypes.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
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
                      {data.supplyTypes.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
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
                </div>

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

          <div className="rounded-2xl border border-[rgba(11,77,140,0.12)] bg-[rgba(11,77,140,0.03)] p-5 shadow-sm">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[rgba(11,77,140,0.1)] text-[#043793]">
              <Receipt size={26} />
            </div>
            <h3 className="mb-2 text-sm font-bold text-[#043793]">About E-Invoice Drafts</h3>
            <p className="mb-4 text-xs leading-relaxed text-slate-500">
              This page saves an invoice draft in this system. It is not connected to the GST portal.
            </p>
            <ul className="space-y-2">
              {[
                'Tax rates are taken from the HSN code',
                'CGST and SGST apply within a state, IGST between states',
                'The IRN and QR code are issued only by the government portal',
              ].map((bullet) => (
                <li key={bullet} className="text-xs text-slate-500">
                  • {bullet}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
