import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, Truck } from 'lucide-react'
import type { TransferDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton, OpsNewButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR, formatNumber } from '@/modules/Inventory/utils/format'

export default function TransfersTab() {
  const navigate = useNavigate()
  const { data: transfers = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-transfers'],
    queryFn: inventoryOperationsService.getTransfers,
  })

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string | undefined>>({})

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return transfers.filter(
      (doc) =>
        (!term ||
          doc.transferNo.toLowerCase().includes(term) ||
          doc.from.toLowerCase().includes(term) ||
          doc.to.toLowerCase().includes(term)) &&
        (!filters.from || doc.from === filters.from) &&
        (!filters.status || doc.status === filters.status),
    )
  }, [transfers, search, filters])

  const columns: ColumnsType<TransferDoc> = [
    {
      title: 'Transfer No',
      dataIndex: 'transferNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/stock-transfer/${record.id}`)
          }}
          className="font-semibold text-[#155DFC] hover:underline"
        >
          {value}
        </button>
      ),
    },
    { title: 'From', dataIndex: 'from', render: (v: string) => <span className="font-medium text-[#0F2A66]">{v}</span> },
    { title: 'To', dataIndex: 'to', render: (v: string) => <span className="font-medium text-[#0F2A66]">{v}</span> },
    { title: 'Created', dataIndex: 'created' },
    { title: 'Dispatched', dataIndex: 'dispatched' },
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
      render: (value: TransferDoc['status']) => <OpsStatusPill status={value} />,
    },
  ]

  const inTransit = transfers.filter((doc) => doc.status === 'In transit')

  return (
    <div>
      <OpsToolbar
        title="Stock Transfer"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          {
            key: 'from',
            label: 'From warehouse',
            options: [...new Set(transfers.map((doc) => doc.from))].map((v) => ({ label: v, value: v })),
          },
          {
            key: 'status',
            label: 'Status',
            options: ['Draft', 'In transit', 'pending', 'Received', 'Cancelled'].map((v) => ({
              label: v,
              value: v,
            })),
          },
        ]}
        values={filters}
        onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        actions={
          <>
            <OpsExportButton />
            <OpsNewButton
              label="New Transfer"
              onClick={() => navigate('/inventory/inventory-operations/stock-transfer/new')}
            />
          </>
        }
      />

      <OpsStatRow>
        <OpsStatCard
          label="In transit"
          value={inTransit.length}
          icon={<Truck size={15} />}
        />
        <OpsStatCard
          label="Variance pending"
          value={1}
          note="Short qty waiting for approval"
          tone="warn"
          icon={<AlertTriangle size={15} />}
        />
        <OpsStatCard
          label="Received"
          value={transfers.filter((doc) => doc.status === 'Received').length}
          icon={<Truck size={15} />}
        />
      </OpsStatRow>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        onRowClick={(record) =>
          navigate(`/inventory/inventory-operations/stock-transfer/${record.id}`)
        }
        footerLeft={`Showing ${filtered.length} of ${transfers.length} transfers`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1200}
      />
    </div>
  )
}
