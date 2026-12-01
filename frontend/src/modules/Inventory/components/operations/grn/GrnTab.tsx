import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, FileText, RefreshCw, Truck } from 'lucide-react'
import type { GrnDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton, OpsNewButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR, formatNumber } from '@/modules/Inventory/utils/format'

export default function GrnTab() {
  const navigate = useNavigate()
  const { data: grns = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-grns'],
    queryFn: inventoryOperationsService.getGrns,
  })

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string | undefined>>({})

  const warehouseOptions = useMemo(
    () => [...new Set(grns.map((grn) => grn.warehouse))].map((v) => ({ label: v, value: v })),
    [grns],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return grns.filter(
      (grn) =>
        (!term ||
          grn.grnNo.toLowerCase().includes(term) ||
          grn.poNo.toLowerCase().includes(term) ||
          grn.vendor.toLowerCase().includes(term) ||
          grn.invoiceDc.toLowerCase().includes(term)) &&
        (!filters.warehouse || grn.warehouse === filters.warehouse) &&
        (!filters.status || grn.status === filters.status),
    )
  }, [grns, search, filters])

  const columns: ColumnsType<GrnDoc> = [
    {
      title: 'GRN No',
      dataIndex: 'grnNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/grn/${record.id}`)
          }}
          className="font-semibold text-[#155DFC] hover:underline"
        >
          {value}
        </button>
      ),
    },
    { title: 'PO No', dataIndex: 'poNo' },
    {
      title: 'Vendor',
      dataIndex: 'vendor',
      render: (value: string, record) => (
        <div className="flex flex-col">
          <span className="font-semibold text-[#155DFC]">{value}</span>
          <span className="text-[10px] text-[#8095AE]">{record.vendorCode}</span>
        </div>
      ),
    },
    { title: 'Warehouse', dataIndex: 'warehouse' },
    { title: 'GRN Date', dataIndex: 'grnDate' },
    { title: 'Vendor Invoice / DC No', dataIndex: 'invoiceDc' },
    { title: 'Lines', dataIndex: 'lines', align: 'right' },
    { title: 'Products', dataIndex: 'products', align: 'right' },
    {
      title: 'Received Qty',
      dataIndex: 'receivedQty',
      align: 'right',
      render: (value: number) => <span className="tabular-nums">{formatNumber(value)}</span>,
    },
    {
      title: 'Rejected Qty',
      dataIndex: 'rejectedQty',
      align: 'right',
      render: (value: number) => (
        <span className={`tabular-nums ${value > 0 ? 'font-medium text-[#E7000B]' : ''}`}>
          {formatNumber(value)}
        </span>
      ),
    },
    {
      title: 'Full Amount (₹)',
      dataIndex: 'fullAmount',
      align: 'right',
      render: (value: number) => <span className="tabular-nums">{formatINR(value)}</span>,
    },
    {
      title: 'Accepted (₹)',
      dataIndex: 'acceptedValue',
      align: 'right',
      render: (value: number) => (
        <span className="font-semibold tabular-nums text-[#0F2A66]">{formatINR(value)}</span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (value: GrnDoc['status']) => <OpsStatusPill status={value} />,
    },
  ]

  return (
    <div>
      <OpsToolbar
        title="Goods Receipt Note (GRN)"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          { key: 'warehouse', label: 'Warehouse', options: warehouseOptions },
          {
            key: 'status',
            label: 'Status',
            options: ['Posted', 'Pending Approval', 'Draft', 'Rejected'].map((v) => ({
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
              label="Receive GRN"
              onClick={() => navigate('/inventory/inventory-operations/grn/new')}
            />
          </>
        }
      />

      <OpsStatRow cols={4}>
        <OpsStatCard
          label="Open POs to receive"
          value={7}
          note="₹12,40,500 pending"
          icon={<Truck size={15} />}
        />
        <OpsStatCard
          label="Drafts"
          value={2}
          note="Received, not yet posted"
          icon={<FileText size={15} />}
        />
        <OpsStatCard
          label="Posted this month"
          value={14}
          note="Awaiting putaway in WMS: 3"
          tone="success"
          icon={<CheckCircle2 size={15} />}
        />
        <OpsStatCard
          label="Rejected"
          value={1}
          note="Full rejected only"
          tone="danger"
          icon={<RefreshCw size={15} />}
        />
      </OpsStatRow>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        onRowClick={(record) => navigate(`/inventory/inventory-operations/grn/${record.id}`)}
        footerLeft={`Showing ${filtered.length} of ${grns.length} records`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1300}
      />
    </div>
  )
}
