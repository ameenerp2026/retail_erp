import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, FileText, Plus } from 'lucide-react'
import type { OpeningStockDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton, OpsNewButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR, formatNumber } from '@/modules/Inventory/utils/format'

export default function OpeningStockTab() {
  const navigate = useNavigate()
  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-opening-stock'],
    queryFn: inventoryOperationsService.getOpeningStock,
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
          doc.createdBy.toLowerCase().includes(term)) &&
        (!filters.warehouse || doc.warehouse === filters.warehouse) &&
        (!filters.status || doc.status === filters.status),
    )
  }, [docs, search, filters])

  const postedValue = docs
    .filter((doc) => doc.status === 'Posted')
    .reduce((sum, doc) => sum + doc.value, 0)

  const columns: ColumnsType<OpeningStockDoc> = [
    {
      title: 'Doc No',
      dataIndex: 'docNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/opening-stock/${record.id}`)
          }}
          className="font-semibold text-[#155DFC] hover:underline"
        >
          {value}
        </button>
      ),
    },
    {
      title: 'Warehouse',
      dataIndex: 'warehouse',
      render: (value: string) => <span className="font-medium text-[#0F2A66]">{value}</span>,
    },
    { title: 'Entry Date', dataIndex: 'entryDate' },
    { title: 'Lines', dataIndex: 'lines', align: 'right' },
    { title: 'Products', dataIndex: 'products', align: 'right' },
    {
      title: 'Total Qty',
      dataIndex: 'qty',
      align: 'right',
      render: (value: number) => <span className="tabular-nums">{formatNumber(value)}</span>,
    },
    {
      title: 'Total Value (₹)',
      dataIndex: 'value',
      align: 'right',
      render: (value: number) => (
        <span className="font-semibold tabular-nums text-[#0F2A66]">{formatINR(value)}</span>
      ),
    },
    { title: 'Created By', dataIndex: 'createdBy' },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (value: OpeningStockDoc['status']) => <OpsStatusPill status={value} />,
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              navigate(`/inventory/inventory-operations/opening-stock/${record.id}`)
            }}
            className="h-7 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-[#334155] hover:bg-slate-50"
          >
            View
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              navigate(`/inventory/inventory-operations/opening-stock/${record.id}`)
            }}
            className="h-7 rounded-md border border-slate-200 px-2 text-[11px] font-medium text-[#334155] hover:bg-slate-50"
          >
            Edit
          </button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <OpsToolbar
        title="Opening Stock"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
          {
            key: 'status',
            label: 'Status',
            options: ['Posted', 'Pending Approval', 'Draft'].map((v) => ({ label: v, value: v })),
          },
        ]}
        values={filters}
        onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        actions={
          <>
            <OpsExportButton />
            <OpsNewButton
              label="New Opening Stock"
              onClick={() => navigate('/inventory/inventory-operations/opening-stock/new')}
            />
          </>
        }
      />

      <OpsStatRow>
        <OpsStatCard
          label="Posted"
          value={docs.filter((doc) => doc.status === 'Posted').length}
          note={`${formatINR(postedValue)} stock value in ledger`}
          tone="success"
          icon={<CheckCircle2 size={15} />}
        />
        <OpsStatCard
          label="Pending approval"
          value={docs.filter((doc) => doc.status === 'Pending Approval').length}
          note="Awaiting stock controller sign-off"
          tone="warn"
          icon={<FileText size={15} />}
        />
        <OpsStatCard
          label="Drafts"
          value={docs.filter((doc) => doc.status === 'Draft').length}
          note="No stock effect yet"
          icon={<FileText size={15} />}
        />
      </OpsStatRow>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        onRowClick={(record) =>
          navigate(`/inventory/inventory-operations/opening-stock/${record.id}`)
        }
        footerLeft={`Showing ${filtered.length} of ${docs.length} records`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1100}
      />

      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#64748B]">
        <Plus size={12} />
        <span>Opening stock can only be posted before the inventory period is closed.</span>
      </div>
    </div>
  )
}
