import { useMemo, useState } from 'react'
import type { ColumnsType } from 'antd/es/table'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Truck } from 'lucide-react'
import type { MovementDoc } from '@/types/inventoryOperations'
import { inventoryOperationsService } from '@/services/inventoryOperationsService'
import OpsToolbar, { OpsExportButton, OpsPrimaryButton } from '../shared/OpsToolbar'
import { OpsPager, OpsStatCard, OpsStatRow, OpsStatusPill, OpsTable } from '../shared/OpsUI'
import { formatINR, formatNumber } from '@/modules/Inventory/utils/format'

type Direction = 'incoming' | 'outgoing'

export default function ReturnsTab() {
  const navigate = useNavigate()
  const [direction, setDirection] = useState<Direction>('incoming')
  const [search, setSearch] = useState('')

  const { data: incoming = [], isLoading: loadingIn } = useQuery({
    queryKey: ['inventory-operations-returns-in'],
    queryFn: inventoryOperationsService.getReturnsIn,
  })
  const { data: outgoing = [], isLoading: loadingOut } = useQuery({
    queryKey: ['inventory-operations-returns-out'],
    queryFn: inventoryOperationsService.getReturnsOut,
  })

  const docs = direction === 'incoming' ? incoming : outgoing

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

  const columns: ColumnsType<MovementDoc> = [
    {
      title: 'Return Doc No',
      dataIndex: 'docNo',
      render: (value: string, record) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            navigate(`/inventory/inventory-operations/stock-returns/${record.id}`)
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
        title="Stock Returns"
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
        actions={
          <>
            <OpsExportButton />
            {direction === 'outgoing' && (
              <OpsPrimaryButton
                label="New Return"
                icon={<span className="text-sm leading-none">+</span>}
                onClick={() => navigate('/inventory/inventory-operations/stock-returns/RDN-2611')}
              />
            )}
          </>
        }
      />

      <div className="mb-4 flex items-center gap-5 border-b border-slate-200">
        {(['incoming', 'outgoing'] as Direction[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setDirection(key)}
            className={`-mb-px border-b-2 pb-2 text-xs font-medium capitalize transition ${
              direction === key
                ? 'border-[#155DFC] font-semibold text-[#155DFC]'
                : 'border-transparent text-[#64748B] hover:text-[#0F2A66]'
            }`}
          >
            {key}
          </button>
        ))}
      </div>

      <OpsStatRow>
        {direction === 'incoming' ? (
          <>
            <OpsStatCard
              label="Yet to receive"
              value={incoming.filter((doc) => doc.status === 'pending').length}
              icon={<Truck size={15} />}
            />
            <OpsStatCard
              label="Received"
              value={incoming.filter((doc) => doc.status === 'Received').length}
              icon={<Truck size={15} />}
            />
            <OpsStatCard
              label="Cancelled"
              value={incoming.filter((doc) => doc.status === 'Cancelled').length}
              icon={<Truck size={15} />}
            />
          </>
        ) : (
          <>
            <OpsStatCard
              label="Yet to dispatch"
              value={outgoing.filter((doc) => doc.status === 'pending').length}
              icon={<Truck size={15} />}
            />
            <OpsStatCard
              label="Dispatched"
              value={outgoing.filter((doc) => doc.status === 'Received').length}
              icon={<Truck size={15} />}
            />
            <OpsStatCard
              label="Cancelled"
              value={outgoing.filter((doc) => doc.status === 'Cancelled').length}
              icon={<Truck size={15} />}
            />
          </>
        )}
      </OpsStatRow>

      <OpsTable
        columns={columns}
        data={filtered}
        loading={loadingIn || loadingOut}
        onRowClick={(record) =>
          navigate(`/inventory/inventory-operations/stock-returns/${record.id}`)
        }
        footerLeft={`Showing ${filtered.length} of ${docs.length} returns`}
        footerRight={<OpsPager label="Page 1 of 1" />}
        scrollX={1150}
      />
    </div>
  )
}
