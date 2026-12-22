import { Download, Info, Printer } from 'lucide-react'
import { formatRupees } from '@/utils/formatRupees'
import { generateDocumentPdf, type PdfSection } from '@/utils/generateDocumentPdf'

export type DraftDocumentSpec = {
  title: 'E-Invoice' | 'E-Way Bill'
  documentNumber: string
  /** What the user still has to do, because nothing is sent to the government */
  notice: string
  sections: PdfSection[]
  totalLabel: string
  totalValue: number
}

type Props = {
  spec: DraftDocumentSpec
  onNew: () => void
}

/** A saved draft. It is never shown as registered with the government portal. */
export default function DraftDocument({ spec, onNew }: Props) {
  const { title, documentNumber, notice, sections, totalLabel, totalValue } = spec

  // The PDF font has no rupee sign
  const downloadPdf = () =>
    generateDocumentPdf({
      documentTitle: `${title} (DRAFT)`,
      referenceLabel: 'DOCUMENT NUMBER',
      referenceValue: documentNumber,
      metaLine: 'Status: Draft - not registered with the government portal',
      sectionRows: [sections.slice(0, 2), sections.slice(2)]
        .filter((row) => row.length > 0)
        .map((row) =>
          row.map((section) => ({
            ...section,
            fields: section.fields.map((field) => ({
              ...field,
              value: field.value.replace(/₹/g, 'Rs. '),
            })),
          }))
        ),
      totalLabel,
      totalValue: formatRupees(totalValue, 'Rs. '),
      footerNote: 'Draft for internal use. This is not a valid tax document.',
      filename: `${title.toLowerCase().replace(/ /g, '-')}-draft-${documentNumber.replace(/\//g, '-')}.pdf`,
    })

  return (
    <div>
      <div
        role="status"
        className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3"
      >
        <Info size={18} className="mt-0.5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-bold text-amber-800">{title} saved as a draft</p>
          <p className="text-xs text-amber-700">{notice}</p>
        </div>
      </div>

      <div className="section-card">
        <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-slate-500">DOCUMENT NUMBER</p>
            <p className="mt-1 break-all text-sm font-bold text-[#043793]">{documentNumber}</p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Printer size={13} /> Print
            </button>
            <button
              type="button"
              onClick={downloadPdf}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Download size={13} /> Download draft PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="mb-2 text-[10px] font-semibold tracking-wide text-slate-500">{section.title}</p>
              <dl className="space-y-1.5 text-xs">
                {section.fields.map((field) => (
                  <div key={field.label} className="flex justify-between gap-3">
                    <dt className="text-slate-500">{field.label}</dt>
                    <dd className="text-right font-semibold text-slate-700">{field.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-slate-600">
            {totalLabel}: <span className="font-bold text-[#043793]">{formatRupees(totalValue)}</span>
          </p>
          <button
            type="button"
            onClick={onNew}
            className="h-9 rounded-xl bg-[linear-gradient(#093055,#043793)] px-4 text-xs font-semibold text-white"
          >
            Create another
          </button>
        </div>
      </div>
    </div>
  )
}
