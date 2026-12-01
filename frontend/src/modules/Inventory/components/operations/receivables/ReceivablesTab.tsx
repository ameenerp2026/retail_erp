import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Truck } from 'lucide-react'
import type { MovementDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR, formatNumber } from '@/modules/Inventory/utils/format'

export default function ReceivablesTab() {
  const navigate = useNavigate()
  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-receivables'],
    queryFn: inventoryOperationsService.getReceivables,
  })

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string | undefined>>({})

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return docs.filter(
      (doc) =>
        (!term ||
          doc.docNo.toLowerCase().includes(term) ||
          doc.from.toLowerCase().includes(term) ||
          doc.to.toLowerCase().includes(term)) &&
        (!filters.from || doc.from === filters.from) &&
        (!filters.status || doc.status === filters.status),
    )
  }, [docs, search, filters])

  const columns: ColumnsType<MovementDoc> = [
    {
      title: 'SR Doc No',
      dataIndex: 'docNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/stock-receivables/${record.id}`)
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
      render: (value: MovementDoc['status']) => <OpsStatusPill status={value} />,
    },
  ]

  return (
    <div>
      <OpsToolbar
        title="Stock Receivables"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          {
            key: 'from',
            label: 'From warehouse',
            options: [...new Set(docs.map((doc) => doc.from))].map((v) => ({ label: v, value: v })),
          },
          {
            key: 'status',
            label: 'Status',
            options: ['Received', 'pending', 'Cancelled'].map((v) => ({ label: v, value: v })),
          },
        ]}
        values={filters}
        onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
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
          navigate(`/inventory/inventory-operations/stock-receivables/${record.id}`)
        }
        footerLeft={`Showing ${filtered.length} of ${docs.length} receivables`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1150}
      />
    </div>
  )
}
