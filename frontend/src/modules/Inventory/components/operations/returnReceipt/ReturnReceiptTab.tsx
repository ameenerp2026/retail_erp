import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Truck } from 'lucide-react'
import type { ReturnReceiptDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR, formatNumber } from '@/modules/Inventory/utils/format'

export default function ReturnReceiptTab() {
  const navigate = useNavigate()
  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-return-receipts'],
    queryFn: inventoryOperationsService.getReturnReceipts,
  })
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return docs.filter(
      (doc) =>
        !term ||
        doc.docNo.toLowerCase().includes(term) ||
        doc.from.toLowerCase().includes(term) ||
        doc.to.toLowerCase().includes(term),
    )
  }, [docs, search])

  const columns: ColumnsType<ReturnReceiptDoc> = [
    {
      title: 'RND Doc No',
      dataIndex: 'docNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/return-receipt/${record.id}`)
          }}
          className="font-semibold text-[#155DFC] hover:underline"
        >
          {value}
        </button>
      ),
    },
    { title: 'From', dataIndex: 'from' },
    { title: 'To', dataIndex: 'to' },
    { title: 'Arrived', dataIndex: 'arrived' },
    { title: 'Received', dataIndex: 'received' },
    { title: 'Lines', dataIndex: 'lines', align: 'right' },
    { title: 'Products', dataIndex: 'products', align: 'right' },
    {
      title: 'Qty',
      dataIndex: 'qty',
      align: 'right',
      render: (v: number) => <span className="tabular-nums">{formatNumber(v)}</span>,
    },
    {
      title: 'Value (₹)',
      dataIndex: 'value',
      align: 'right',
      render: (v: number) => <span className="font-semibold tabular-nums">{formatINR(v)}</span>,
    },
    {
      title: 'E-Way Bill',
      dataIndex: 'ewayBill',
      render: (v: string) => (
        <span className={`text-[11px] ${v === 'On dispatch' ? 'italic text-[#8095AE]' : 'text-[#475569]'}`}>
          {v}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (value: ReturnReceiptDoc['status']) => <OpsStatusPill status={value} />,
    },
  ]

  return (
    <div>
      <OpsToolbar
        title="Return Receipt"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          {
            key: 'status',
            label: 'Status',
            options: ['Received', 'pending', 'Cancelled'].map((v) => ({ label: v, value: v })),
          },
        ]}
        actions={<OpsExportButton />}
      />

      <OpsStatRow>
        <OpsStatCard
          label="Yet to receive"
          value={docs.filter((doc) => doc.status === 'pending').length}
          icon={<Truck size={15} />}
        />
        <OpsStatCard
          label="Received"
          value={docs.filter((doc) => doc.status === 'Received').length}
          icon={<Truck size={15} />}
        />
        <OpsStatCard
          label="Cancelled"
          value={docs.filter((doc) => doc.status === 'Cancelled').length}
          icon={<Truck size={15} />}
        />
      </OpsStatRow>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        onRowClick={(record) =>
          navigate(`/inventory/inventory-operations/return-receipt/${record.id}`)
        }
        footerLeft={`Showing ${filtered.length} of ${docs.length} return receipts`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1150}
      />
    </div>
  )
}
