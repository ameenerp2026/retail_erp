import { useEffect, useRef } from 'react'
import { Button, Form, Input, Modal, message } from 'antd'
import type { InputRef } from 'antd'
import { getAttributeErrorResponse } from '@/hooks/useAttributes'

type AddAttributeValueModalProps = {
  open: boolean
  attributeName: string
  onClose: () => void
  onSave: (value: string) => Promise<void>
}

export default function AddAttributeValueModal({
  open,
  attributeName,
  onClose,
  onSave,
}: AddAttributeValueModalProps) {
  const [form] = Form.useForm<{ value: string }>()
  const inputRef = useRef<InputRef>(null)

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  const handleSubmit = async ({ value }: { value: string }) => {
    try {
      await onSave(value.trim())
      onClose()
    } catch (error) {
      const response = getAttributeErrorResponse(error)
      if (response?.field === 'value') {
        form.setFields([{ name: 'value', errors: [response.message ?? 'Invalid value'] }])
      } else if (response?.field) {
        message.error(response?.message ?? 'Something went wrong')
      }
    }
  }

  return (
    <Modal
      title={`Add ${attributeName} value`}
      open={open}
      onCancel={onClose}
      keyboard
      footer={[
        <Button key="cancel" onClick={onClose}>
          Cancel
        </Button>,
        <Button key="save" type="primary" onClick={() => form.submit()}>
          + Add Value
        </Button>,
      ]}
    >
      <Form form={form} onFinish={handleSubmit}>
        <label htmlFor="attribute-value" className="mb-1 block text-xs font-medium text-slate-700">
          Value <span className="text-red-500">*</span>
        </label>
        <Form.Item
          name="value"
          className="!mb-0"
          rules={[
            {
              validator: (_, value?: string) =>
                value?.trim()
                  ? value.trim().length <= 50
                    ? Promise.resolve()
                    : Promise.reject(new Error('Value must be 50 characters or fewer'))
                  : Promise.reject(new Error('Value is required')),
            },
          ]}
        >
          <Input
            ref={inputRef}
            id="attribute-value"
            maxLength={50}
            placeholder="e.g. Navy"
            onChange={() => form.setFields([{ name: 'value', errors: [] }])}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}
