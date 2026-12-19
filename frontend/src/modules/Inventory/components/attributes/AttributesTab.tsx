import { useMemo, useRef, useState } from 'react'
import { Download, Pencil, Plus, Upload, X } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  useAddAttributeValue,
  useAttributes,
  useCreateDefinition,
  useRenameDefinitions,
} from '../../../../hooks/useAttributes' // ⬅ check: your hook file path
import type { AttributeDefinition } from '../../../../types/inventory/productSetup/attribute.types'

const NAME_MAX = 30
const VALUE_MAX = 50


function AddValueModal({
  attribute,
  saving,
  onClose,
  onSave,
}: {
  attribute: AttributeDefinition
  saving: boolean
  onClose: () => void
  onSave: (value: string) => Promise<boolean>
}) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string>()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = value.trim()
    if (!trimmed) return setError('Value is required')
    if (trimmed.length > VALUE_MAX) return setError(`Value must be at most ${VALUE_MAX} characters`)
    if (attribute.values.some((v) => v.value.toLowerCase() === trimmed.toLowerCase())) {
      return setError(`"${trimmed}" already exists in ${attribute.name}`)
    }
    setError(undefined)
    const ok = await onSave(trimmed)
    if (ok) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-value-title"
        className="relative z-10 w-full max-w-[430px] rounded-2xl bg-white p-6 shadow-2xl"
      >
        <form onSubmit={handleSubmit}>
          <h3 id="add-value-title" className="text-base font-bold tracking-tight text-[#0F3F91] sm:text-lg">
            Add {attribute.name} value
          </h3>

          <div className="mt-4">
            <label htmlFor="attribute-value" className="block text-xs font-semibold text-slate-800">
              Value <span className="text-red-500">*</span>
            </label>
            <input
              id="attribute-value"
              type="text"
              autoFocus
              placeholder="e.g. Navy"
              value={value}
              maxLength={VALUE_MAX}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && onClose()}
              aria-invalid={!!error}
              aria-describedby={error ? 'attribute-value-error' : undefined}
              className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC]"
            />
            {error && (
              <p id="attribute-value-error" role="alert" className="mt-1 text-xs text-red-600">
                {error}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#155DFC] px-5 text-xs font-medium text-white hover:bg-[#1048c7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={14} aria-hidden="true" />
              <span>{saving ? 'Adding…' : 'Add Value'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

type EditRow = { key: string; id: number | null; name: string; original: string }

function EditAttributesModal({
  attributes,
  saving,
  onClose,
  onSave,
}: {
  attributes: AttributeDefinition[]
  saving: boolean
  onClose: () => void
  onSave: (renames: { id: number; name: string }[], newNames: string[]) => Promise<boolean>
}) {
  const newCounter = useRef(0)
  const [rows, setRows] = useState<EditRow[]>(() =>
    attributes.map((a) => ({ key: `id-${a.id}`, id: a.id, name: a.name, original: a.name })),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})

  const changed = rows.some((r) => r.id === null || r.name.trim() !== r.original)

  const updateName = (key: string, name: string) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, name } : r)))

  const addRow = () => {
    newCounter.current += 1
    setRows((prev) => [...prev, { key: `new-${newCounter.current}`, id: null, name: '', original: '' }])
  }

  const removeNewRow = (key: string) => setRows((prev) => prev.filter((r) => r.key !== key))

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    const seen = new Map<string, string>()
    for (const row of rows) {
      const name = row.name.trim()
      if (!name) next[row.key] = 'Name is required'
      else if (name.length > NAME_MAX) next[row.key] = `Name must be at most ${NAME_MAX} characters`
      else if (seen.has(name.toLowerCase())) next[row.key] = 'Names must be unique'
      else seen.set(name.toLowerCase(), row.key)
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    const renames = rows
      .filter((r) => r.id !== null && r.name.trim() !== r.original)
      .map((r) => ({ id: r.id as number, name: r.name.trim() }))
    const newNames = rows.filter((r) => r.id === null).map((r) => r.name.trim())
    const ok = await onSave(renames, newNames)
    if (ok) onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/40" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-attributes-title"
        className="relative z-10 flex max-h-[90vh] w-full max-w-[480px] flex-col rounded-2xl bg-white p-6 shadow-2xl"
      >
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <Pencil size={18} className="text-[#155DFC]" strokeWidth={2.2} aria-hidden="true" />
              <h3 id="edit-attributes-title" className="text-base font-bold text-slate-900">
                Edit Attributes
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close edit attributes"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-500">
            Rename attributes or add new ones. Changes apply to all organizations and all product setup fields.
          </p>

          <div className="mt-5 min-h-0 space-y-3.5 overflow-y-auto pr-1">
            {rows.map((row, index) => (
              <div key={row.key}>
                <div className="flex items-center gap-4">
                  <label htmlFor={`attr-${row.key}`} className="w-24 shrink-0 text-xs font-semibold text-slate-800">
                    Attribute {index + 1}
                  </label>
                  <input
                    id={`attr-${row.key}`}
                    type="text"
                    value={row.name}
                    maxLength={NAME_MAX}
                    autoFocus={index === 0}
                    placeholder="e.g. Pattern"
                    onChange={(e) => updateName(row.key, e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && onClose()}
                    aria-invalid={!!errors[row.key]}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC]"
                  />
                  {row.id === null && (
                    <button
                      type="button"
                      onClick={() => removeNewRow(row.key)}
                      aria-label={`Remove new attribute ${index + 1}`}
                      className="shrink-0 cursor-pointer text-slate-400 hover:text-slate-600"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
                {errors[row.key] && (
                  <p role="alert" className="mt-1 pl-28 text-xs text-red-600">
                    {errors[row.key]}
                  </p>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addRow}
            className="mt-3 flex w-fit cursor-pointer items-center gap-1 text-xs font-medium text-[#155DFC] hover:underline"
          >
            <Plus size={13} aria-hidden="true" /> Add attribute
          </button>

          <p className="mt-4 text-[11px] text-amber-700">Renaming changes this label everywhere it is used.</p>

          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!changed || saving}
              className="h-9 cursor-pointer rounded-lg bg-[#155DFC] px-5 text-xs font-medium text-white hover:bg-[#1048c7] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function AttributesTab() {
  const { data: attributes = [], isLoading } = useAttributes()
  const addValueMutation = useAddAttributeValue()
  const createDefinitionMutation = useCreateDefinition()
  const renameMutation = useRenameDefinitions()

  const [search, setSearch] = useState('')
  const [addTarget, setAddTarget] = useState<AttributeDefinition | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const totalValues = useMemo(
    () => attributes.reduce((sum, a) => sum + a.values.length, 0),
    [attributes],
  )

  // Search filters values inside each column; columns stay in place
  const visibleColumns = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return attributes
    return attributes.map((a) => ({
      ...a,
      values: a.values.filter((v) => v.value.toLowerCase().includes(q)),
    }))
  }, [attributes, search])

  // Row i = the i-th value of each attribute
  const rowCount = Math.max(0, ...visibleColumns.map((a) => a.values.length))
  const rows = Array.from({ length: rowCount }, (_, i) =>
    visibleColumns.map((a) => a.values[i]?.value ?? ''),
  )

  const handleAddValue = async (value: string): Promise<boolean> => {
    if (!addTarget) return false
    try {
      await addValueMutation.mutateAsync({ definitionId: addTarget.id, value }) // ⬅ check
      return true
    } catch {
      return false // the hook shows the server error
    }
  }

  const handleSaveAttributes = async (
    renames: { id: number; name: string }[],
    newNames: string[],
  ): Promise<boolean> => {
    try {
      // Renames first, so a freed name can be reused by a new attribute
      if (renames.length > 0) await renameMutation.mutateAsync(renames) // ⬅ check
      for (const name of newNames) {
        await createDefinitionMutation.mutateAsync(name) // ⬅ check
      }
      return true
    } catch {
      return false // keep the modal open; the hook shows the error
    }
  }

  const handleExport = () => {
    if (attributes.length === 0) return
    const escape = (s: string) => `"${s.replace(/"/g, '""')}"`
    const header = attributes.map((a) => escape(a.name)).join(',')
    const allRowCount = Math.max(0, ...attributes.map((a) => a.values.length))
    const body = Array.from({ length: allRowCount }, (_, i) =>
      attributes.map((a) => escape(a.values[i]?.value ?? '')).join(','),
    ).join('\n')

    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `attributes_export_${Date.now()}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Attributes exported to CSV')
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col">
            <h2 className="text-base font-bold leading-tight text-slate-900 sm:text-lg">Attributes</h2>
            <span className="text-xs text-slate-400">{totalValues} values</span>
          </div>
          <input
            type="text"
            placeholder="Search values..."
            aria-label="Search attribute values"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 w-44 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none focus:ring-1 focus:ring-[#155DFC] sm:w-52"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={attributes.length === 0}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload size={13} className="text-slate-500" aria-hidden="true" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => toast('Import is coming soon')} // TODO: wire to the import API
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download size={13} className="text-slate-500" aria-hidden="true" />
            <span>Import</span>
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            disabled={isLoading}
            className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#155DFC] px-3.5 text-xs font-medium text-white hover:bg-[#1048c7] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Pencil size={13} aria-hidden="true" />
            <span>Edit Attributes</span>
          </button>
        </div>
      </div>

      {/* Table: one horizontal scroll only, page scrolls vertically */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">Loading attributes…</p>
        ) : attributes.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-slate-500">No attributes yet</p>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="mt-3 cursor-pointer text-xs font-medium text-[#155DFC] hover:underline"
            >
              Add your first attribute
            </button>
          </div>
        ) : (
          <table className="w-full table-fixed border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-white">
                {attributes.map((attr) => (
                  <th key={attr.id} className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate" title={attr.name}>
                        {attr.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAddTarget(attr)}
                        aria-label={`Add ${attr.name} value`}
                        className="inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded bg-[#155DFC] text-white hover:bg-[#1048c7]"
                      >
                        <Plus size={11} aria-hidden="true" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={attributes.length} className="px-4 py-8 text-center text-sm text-slate-500">
                    No matching values
                  </td>
                </tr>
              ) : (
                rows.map((cells, i) => (
                  <tr key={i} className="transition-colors hover:bg-slate-50/70">
                    {cells.map((cell, j) => (
                      <td
                        key={visibleColumns[j].id}
                        className="truncate px-4 py-3 text-xs text-slate-700"
                        title={cell || undefined}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {addTarget && (
        <AddValueModal
          key={addTarget.id}
          attribute={addTarget}
          saving={addValueMutation.isPending}
          onClose={() => setAddTarget(null)}
          onSave={handleAddValue}
        />
      )}

      {editOpen && (
        <EditAttributesModal
          attributes={attributes}
          saving={renameMutation.isPending || createDefinitionMutation.isPending}
          onClose={() => setEditOpen(false)}
          onSave={handleSaveAttributes}
        />
      )}
    </div>
  )
}