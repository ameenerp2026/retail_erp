import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { Activity } from 'lucide-react'
import type { ActivityEntry } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton } from '../shared/OpsToolbar'
import { OpsPager, OpsTable } from '../shared/OpsUI'

export default function ActivityTab() {
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-activity'],
    queryFn: inventoryOperationsService.getActivity,
  })
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string | undefined>>({})

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return entries.filter(
      (entry) =>
        (!term ||
          entry.actor.toLowerCase().includes(term) ||
          entry.action.toLowerCase().includes(term) ||
          entry.document.toLowerCase().includes(term) ||
          entry.warehouse.toLowerCase().includes(term)) &&
        (!filters.type || entry.documentType === filters.type) &&
        (!filters.warehouse || entry.warehouse === filters.warehouse),
    )
  }, [entries, search, filters])

  const columns: ColumnsType<ActivityEntry> = [
    { title: 'Time', dataIndex: 'time', width: 140 },
    {
      title: 'Actor',
      dataIndex: 'actor',
      render: (value: string) => <span className="font-semibold text-[#0F2A66]">{value}</span>,
    },
    {
      title: 'Activity',
      dataIndex: 'action',
      render: (value: string) => (
        <span className="flex items-start gap-2">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#155DFC]">
            <Activity size={11} />
          </span>
          {value}
        </span>
      ),
    },
    {
      title: 'Document',
      dataIndex: 'document',
      render: (value: string) => (
        <span className="font-medium text-[#155DFC]">{value}</span>
      ),
    },
    { title: 'Type', dataIndex: 'documentType' },
    { title: 'Warehouse', dataIndex: 'warehouse' },
    {
      title: 'Amount (₹)',
      dataIndex: 'amount',
      align: 'right',
      render: (value: string) => <span className="tabular-nums text-[#475569]">{value}</span>,
    },
  ]

  return (
    <div>
      <OpsToolbar
        title="Activity"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        filters={[
          {
            key: 'type',
            label: 'Document type',
            options: [
              'Opening Stock',
              'GRN',
              'Adjustment',
              'Transfer',
              'Receivable',
              'Return',
              'Return Receipt',
              'Stock Count',
            ].map((v) => ({ label: v, value: v })),
          },
          {
            key: 'warehouse',
            label: 'Warehouse',
            options: [...new Set(entries.map((entry) => entry.warehouse))].map((v) => ({
              label: v,
              value: v,
            })),
          },
        ]}
        values={filters}
        onChange={(key, value) => setFilters((prev) => ({ ...prev, [key]: value }))}
        actions={<OpsExportButton />}
      />

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        footerLeft={`Showing ${filtered.length} of ${entries.length} activities`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1000}
      />
    </div>
  )
}
