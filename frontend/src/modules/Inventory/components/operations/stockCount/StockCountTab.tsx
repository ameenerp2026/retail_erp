import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock, FileText } from 'lucide-react'
import toast from 'react-hot-toast'
import type { StockCountDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsChips, OpsExportButton, OpsImportButton, OpsNewButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR } from '@/modules/Inventory/utils/format'
import NewStockCountDrawer from './NewStockCountDrawer'

const CHIP_LABELS: Record<string, string> = {
  all: 'All',
  Counting: 'Counting',
  'Pending Approval': 'Pending approval',
  Posted: 'Posted',
  Cancelled: 'Cancelled',
}

export default function StockCountTab() {
  const navigate = useNavigate()
  const { data: counts = [], isLoading } = useQuery({
    queryKey: ['inventory-operations-stock-counts'],
    queryFn: inventoryOperationsService.getStockCounts,
  })
  const [chip, setChip] = useState('all')
  const [search, setSearch] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)

  const chips = useMemo(
    () =>
      ['all', 'Counting', 'Pending Approval', 'Posted', 'Cancelled'].map((key) => ({
        key,
        label: CHIP_LABELS[key],
        count:
          key === 'all' ? counts.length : counts.filter((count) => count.status === key).length,
      })),
    [counts],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return counts.filter(
      (count) =>
        (chip === 'all' || count.status === chip) &&
        (!term ||
          count.countNo.toLowerCase().includes(term) ||
          count.warehouse.toLowerCase().includes(term)),
    )
  }, [counts, chip, search])

  const columns: ColumnsType<StockCountDoc> = [
    {
      title: 'Count No',
      dataIndex: 'countNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/stock-count/${record.id}`)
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
      render: (value: string, record) => (
        <div className="flex flex-col">
          <span className="font-medium text-[#0F2A66]">{value}</span>
          <span className="text-[10px] text-[#8095AE]">{record.warehouseCode}</span>
        </div>
      ),
    },
    {
      title: 'Scope',
      dataIndex: 'scope',
      render: (value: string) => (
        <span
          className={`rounded px-2 py-1 text-[10.5px] font-medium ${
            value.startsWith('Bins')
              ? 'bg-[#EFF6FF] text-[#155DFC]'
              : value.startsWith('Category')
                ? 'bg-[#EEF2FF] text-[#4338CA]'
                : 'bg-[#EFF6FF] text-[#155DFC]'
          }`}
        >
          {value}
        </span>
      ),
    },
    { title: 'Count Date', dataIndex: 'countDate' },
    {
      title: 'Counted',
      dataIndex: 'counted',
      render: (value: string) => <span className="tabular-nums text-[#475569]">{value}</span>,
    },
    {
      title: 'Variance Qty',
      dataIndex: 'varianceQty',
      align: 'right',
      render: (value: number) =>
        value === 0 ? (
          <span className="text-slate-300">—</span>
        ) : (
          <span className="font-medium text-[#C2410C]">{value}</span>
        ),
    },
    {
      title: 'Value (₹)',
      dataIndex: 'value',
      align: 'right',
      render: (value: number) =>
        value === 0 ? (
          <span className="text-slate-300">—</span>
        ) : (
          <span className="font-semibold text-[#C2410C]">{formatINR(value)}</span>
        ),
    },
    {
      title: 'Accuracy',
      dataIndex: 'accuracy',
      align: 'right',
      render: (value: number) =>
        value === 0 ? (
          <span className="text-slate-300">—</span>
        ) : (
          <span className="font-semibold text-[#155DFC]">{value}%</span>
        ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (value: StockCountDoc['status']) => <OpsStatusPill status={value} />,
    },
    {
      title: 'Approved By',
      dataIndex: 'approvedBy',
      render: (value: string, record) =>
        record.status === 'Pending Approval' ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              toast.success(`${record.countNo} approved`)
            }}
            className="h-7 rounded-md bg-[#155DFC] px-3 text-[11px] font-medium text-white hover:bg-[#1048c7]"
          >
            Approve
          </button>
        ) : (
          <span className={value === '—' ? 'text-slate-300' : 'text-[#475569]'}>{value}</span>
        ),
    },
  ]

  return (
    <div>
      <OpsToolbar
        title="Stock Count"
        count={filtered.length}
        search={search}
        onSearch={setSearch}
        actions={
          <>
            <OpsExportButton />
            <OpsImportButton />
            <OpsNewButton label="New Stock Count" onClick={() => setDrawerOpen(true)} />
          </>
        }
      />

      <OpsStatRow>
        <OpsStatCard
          label="Drafts"
          value={2}
          note="No stock effect yet"
          icon={<FileText size={15} />}
        />
        <OpsStatCard
          label="Pending approval"
          value={1}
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

      <div className="mb-3 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <OpsChips items={chips} active={chip} onChange={setChip} />
        <div className="relative">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search CNT no, warehouse..."
            className="h-7 w-60 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-[11px] text-[#334155] placeholder:text-slate-400 focus:border-[#155DFC] focus:outline-none"
          />
        </div>
      </div>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={isLoading}
        onRowClick={(record) => navigate(`/inventory/inventory-operations/stock-count/${record.id}`)}
        footerLeft={
          <span>
            Showing 1–{filtered.length} of {counts.length} counts{' '}
            <span className="text-slate-300">•</span> Scope locks: 1 Active
          </span>
        }
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1150}
      />

      <NewStockCountDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  )
}
