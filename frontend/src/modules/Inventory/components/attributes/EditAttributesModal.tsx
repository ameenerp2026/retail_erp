import { useEffect, useRef, useState } from 'react'
import { Button, Form, Input, Modal, message } from 'antd'
import type { InputRef } from 'antd'
import { getAttributeErrorResponse } from '@/hooks/useAttributes'
import type {
  AttributeDefinition,
  CreatedAttributeDefinition,
  RenameItem,
} from '@/services/inventory/productSetup/attribute.types'

type AttributeDraftRow = {
  fieldKey: string
  id?: number
  slot: number
  name: string
  originalName: string
}

type EditAttributesModalProps = {
  open: boolean
  attributes: AttributeDefinition[]
  canCreate: boolean
  isSaving: boolean
  onClose: () => void
  onRename: (items: RenameItem[]) => Promise<void>
  onCreate: (name: string) => Promise<CreatedAttributeDefinition>
}

export default function EditAttributesModal({
  open,
  attributes,
  canCreate,
  isSaving,
  onClose,
  onRename,
  onCreate,
}: EditAttributesModalProps) {
  const [form] = Form.useForm()
  const [draft, setDraft] = useState<AttributeDraftRow[]>(() =>
    attributes.map((attribute) => ({
      fieldKey: `attribute-${attribute.id}`,
      id: attribute.id,
      slot: attribute.slot,
      name: attribute.name,
      originalName: attribute.name,
    })),
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const firstInputRef = useRef<InputRef>(null)
  const nextRowNumber = useRef(0)

  useEffect(() => {
    const frame = requestAnimationFrame(() => firstInputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  const updateName = (fieldKey: string, name: string) => {
    setDraft((current) =>
      current.map((row) => (row.fieldKey === fieldKey ? { ...row, name } : row)),
    )
    setErrors((current) => ({ ...current, [fieldKey]: '' }))
    form.setFields([{ name: fieldKey, errors: [] }])
  }

  const addAttribute = () => {
    const nextSlot = Math.max(0, ...draft.map((attribute) => attribute.slot)) + 1
    nextRowNumber.current += 1
    setDraft((current) => [
      ...current,
      {
        fieldKey: `new-${nextRowNumber.current}`,
        slot: nextSlot,
        name: '',
        originalName: '',
      },
    ])
  }

  const setRowError = (fieldKey: string, error: string) => {
    setErrors((current) => ({ ...current, [fieldKey]: error }))
    form.setFields([{ name: fieldKey, errors: [error] }])
  }

  const handleSave = async () => {
    const normalized = draft.map((row) => ({ ...row, name: row.name.trim() }))
    const nextErrors: Record<string, string> = {}
    const byName = new Map<string, string[]>()

    normalized.forEach((row) => {
      if (!row.name) nextErrors[row.fieldKey] = 'Attribute name is required'
      else if (row.name.length > 30) {
        nextErrors[row.fieldKey] = 'Name must be 30 characters or fewer'
      }

      const key = row.name.toLowerCase()
      if (key) byName.set(key, [...(byName.get(key) ?? []), row.fieldKey])
    })

    byName.forEach((fieldKeys) => {
      if (fieldKeys.length > 1) {
        fieldKeys.forEach((fieldKey) => {
          nextErrors[fieldKey] = 'Attribute names must be unique'
        })
      }
    })

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const changedRows = normalized.filter(
      (row) => row.id !== undefined && row.name !== row.originalName,
    )
    const renameItems: RenameItem[] = changedRows.flatMap((row) =>
      row.id === undefined ? [] : [{ id: row.id, name: row.name }],
    )
    const newRows = normalized.filter((row) => row.id === undefined)

    setSaving(true)
    try {
      if (renameItems.length > 0) {
        try {
          await onRename(renameItems)
          const changedById = new Map(changedRows.map((row) => [row.id, row.name]))
          setDraft((current) =>
            current.map((row) => {
              const name = row.id === undefined ? undefined : changedById.get(row.id)
              return name === undefined ? row : { ...row, name, originalName: name }
            }),
          )
        } catch (error) {
          const response = getAttributeErrorResponse(error)
          const fieldMatch = response?.field?.match(/^items\.(\d+)\.name$/)
          if (fieldMatch) {
            const invalidRow = changedRows[Number(fieldMatch[1])]
            const serverMessage = response?.message ?? 'Invalid name'
            if (invalidRow) setRowError(invalidRow.fieldKey, serverMessage)
            else message.error(response?.message ?? 'Something went wrong')
          } else if (response?.field) {
            message.error(response.message ?? 'Something went wrong')
          }
          return
        }
      }

      for (const row of newRows) {
        try {
          const created = await onCreate(row.name)
          setDraft((current) =>
            current.map((currentRow) =>
              currentRow.fieldKey === row.fieldKey
                ? {
                    ...currentRow,
                    id: created.id,
                    slot: created.slot,
                    name: created.name,
                    originalName: created.name,
                  }
                : currentRow,
            ),
          )
        } catch (error) {
          const response = getAttributeErrorResponse(error)
          if (response?.field === 'name') {
            setRowError(row.fieldKey, response.message ?? 'Invalid name')
          } else if (response?.field) {
            message.error(response.message ?? 'Something went wrong')
          }
          return
        }
      }

      onClose()
    } finally {
      setSaving(false)
    }
  }

  const hasChanges = draft.some(
    (row) => row.id === undefined || row.name.trim() !== row.originalName,
  )

  return (
    <Modal
      title="Edit Attributes"
      open={open}
      onCancel={onClose}
      keyboard
      footer={[
        <Button key="cancel" onClick={onClose}>
          Cancel
        </Button>,
        <Button
          key="save"
          type="primary"
          loading={isSaving || saving}
          disabled={isSaving || saving || !hasChanges}
          onClick={() => void handleSave()}
        >
          Save Changes
        </Button>,
      ]}
    >
      <p className="mb-4 text-xs leading-relaxed text-slate-500">
        Rename the attributes for your inventory catalog. Changes apply to all organizations and
        all product setup fields.
      </p>
      <Form form={form} component={false}>
        <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
          {draft
            .slice()
            .sort((a, b) => a.slot - b.slot)
            .map((attribute, index) => (
              <div
                key={attribute.fieldKey}
                className="grid grid-cols-[96px_minmax(0,1fr)] items-start gap-3"
              >
                <label
                  htmlFor={`attribute-name-${attribute.fieldKey}`}
                  className="pt-2 text-xs font-medium text-slate-700"
                >
                  Attribute {attribute.slot}
                </label>
                <div>
                  <Input
                    ref={index === 0 ? firstInputRef : undefined}
                    id={`attribute-name-${attribute.fieldKey}`}
                    value={attribute.name}
                    maxLength={30}
                    status={errors[attribute.fieldKey] ? 'error' : undefined}
                    aria-invalid={Boolean(errors[attribute.fieldKey])}
                    aria-describedby={
                      errors[attribute.fieldKey]
                        ? `attribute-name-error-${attribute.fieldKey}`
                        : undefined
                    }
                    onChange={(event) => updateName(attribute.fieldKey, event.target.value)}
                  />
                  {errors[attribute.fieldKey] && (
                    <p
                      id={`attribute-name-error-${attribute.fieldKey}`}
                      className="mt-1 text-xs text-red-600"
                    >
                      {errors[attribute.fieldKey]}
                    </p>
                  )}
                </div>
              </div>
            ))}
        </div>
      </Form>
      {canCreate && (
        <button
          type="button"
          onClick={addAttribute}
          className="mt-4 text-xs font-medium text-[#155DFC] hover:text-[#1048c7]"
        >
          + Add attribute
        </button>
      )}
      <p className="mt-5 text-xs text-amber-700">
        Renaming changes this label everywhere it is used.
      </p>
    </Modal>
  )
}
