import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock, FileText } from 'lucide-react'
import type { AdjustmentDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton, OpsNewButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'

export default function AdjustmentsTab() {
  const navigate = useNavigate()
  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-adjustments'],
    queryFn: inventoryOperationsService.getAdjustments,
  })

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string | undefined>>({})

  const warehouseOptions = useMemo(
    () => [...new Set(docs.map((doc) => doc.warehouse))].map((v) => ({ label: v, value: v })),
    [docs],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return docs.filter(
      (doc) =>
        (!term ||
          doc.docNo.toLowerCase().includes(term) ||
          doc.warehouse.toLowerCase().includes(term) ||
          doc.reason.toLowerCase().includes(term) ||
          doc.createdBy.toLowerCase().includes(term)) &&
        (!filters.warehouse || doc.warehouse === filters.warehouse) &&
        (!filters.status || doc.status === filters.status),
    )
  }, [docs, search, filters])

  const columns: ColumnsType<AdjustmentDoc> = [
    {
      title: 'Adj Doc No',
      dataIndex: 'docNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/stock-adjustment/${record.id}`)
          }}
          className="font-semibold text-[#155DFC] hover:underline"
        >
          {value}
        </button>
      ),
    },
    { title: 'Warehouse', dataIndex: 'warehouse' },
    { title: 'Date', dataIndex: 'date' },
    { title: 'Lines', dataIndex: 'lines', align: 'right' },
    { title: 'Products', dataIndex: 'products', align: 'right' },
    {
      title: 'Qty In',
      dataIndex: 'qtyIn',
      align: 'right',
      render: (value: number) => (
        <span className={value > 0 ? 'font-medium text-[#009966]' : 'text-slate-300'}>
          {value > 0 ? `+${value}` : '0'}
        </span>
      ),
    },
    {
      title: 'Qty Out',
      dataIndex: 'qtyOut',
      align: 'right',
      render: (value: number) => (
        <span className={value > 0 ? 'font-medium text-[#E7000B]' : 'text-slate-300'}>
          {value > 0 ? `−${value}` : '0'}
        </span>
      ),
    },
    {
      title: 'Net Value (₹)',
      dataIndex: 'netValue',
      align: 'right',
      render: (value: number) => (
        <span
          className={`font-semibold tabular-nums ${
            value < 0 ? 'text-[#E7000B]' : 'text-[#009966]'
          }`}
        >
          {`${value < 0 ? '−' : '+'}${formatINR(Math.abs(value))}`}
        </span>
      ),
    },
    { title: 'Reason', dataIndex: 'reason' },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (value: AdjustmentDoc['status']) => <OpsStatusPill status={value} />,
    },
    { title: 'Created By', dataIndex: 'createdBy' },
    { title: 'Posted On', dataIndex: 'postedOn' },
  ]

  return (
    <div>
      <OpsToolbar
        title="Stock Adjustment"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
          {
            key: 'status',
            label: 'Status',
            options: ['Draft', 'Pending Approval', 'Posted', 'Rejected'].map((v) => ({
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
              label="New Adjustment"
              onClick={() => navigate('/inventory/inventory-operations/stock-adjustment/new')}
            />
          </>
        }
      />

      <OpsStatRow>
        <OpsStatCard
          label="Drafts"
          value={docs.filter((doc) => doc.status === 'Draft').length}
          note="No stock effect yet"
          icon={<FileText size={15} />}
        />
        <OpsStatCard
          label="Pending approval"
          value={docs.filter((doc) => doc.status === 'Pending Approval').length}
          note="−₹5,040 waiting"
          tone="warn"
          icon={<Clock size={15} />}
        />
        <OpsStatCard
          label="Posted this month"
          value={9}
          note="3 self-approved"
          tone="success"
          icon={<CheckCircle2 size={15} />}
        />
      </OpsStatRow>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        onRowClick={(record) =>
          navigate(`/inventory/inventory-operations/stock-adjustment/${record.id}`)
        }
        footerLeft={`Showing 1–${filtered.length} of ${docs.length} adjustments`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1150}
      />
    </div>
  )
}
