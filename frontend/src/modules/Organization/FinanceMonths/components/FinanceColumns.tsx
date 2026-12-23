import type { ColumnsType } from 'antd/es/table'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { FinancePeriod } from '@/types/finance'
import {
  formatDateUTC,
  formatDateTimeUTC24,
  parsePeriodTimestamp,
} from '@/utils/dateFormat'
import StatusTag, { type StatusType } from '@/components/shared/StatusTags'

type ColumnOptions = {
  onSelect?: (period: FinancePeriod) => void
}

function normalizeStatus(status?: string): StatusType {
  if (!status) return 'Open'
  const cap = status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
  if (cap === 'Open' || cap === 'Closed' || cap === 'Provisional') {
    return cap
  }
  return 'Open'
}

function renderChevronSortIcon({ sortOrder }: { sortOrder?: 'ascend' | 'descend' | null }) {
  if (sortOrder === 'ascend') {
    return <ChevronUp size={13} className="text-[#043793]" />
  }
  if (sortOrder === 'descend') {
    return <ChevronDown size={13} className="text-[#043793]" />
  }
  return <ChevronDown size={13} className="text-slate-400" />
}

export function getFinanceSetupColumns({ onSelect }: ColumnOptions = {}): ColumnsType<FinancePeriod> {
  return [
    {
      title: 'PERIOD',
      dataIndex: 'period',
      key: 'period',
      sortIcon: renderChevronSortIcon,
      sorter: (a, b) =>
        parsePeriodTimestamp(a.period, a.startDate) -
        parsePeriodTimestamp(b.period, b.startDate),
      render: (_text, record) => (
        <button
          type="button"
          onClick={() => onSelect?.(record)}
          className="cursor-pointer text-sm font-semibold text-[#043793] hover:underline"
        >
          {record.period}
        </button>
      ),
    },
    {
      title: 'START DATE',
      dataIndex: 'startDate',
      key: 'startDate',
      sortIcon: renderChevronSortIcon,
      sorter: (a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''),
      render: (text: string) => <span className="text-sm text-[#1A2332]">{formatDateUTC(text)}</span>,
    },
    {
      title: 'END DATE',
      dataIndex: 'endDate',
      key: 'endDate',
      sortIcon: renderChevronSortIcon,
      sorter: (a, b) => (a.endDate ?? '').localeCompare(b.endDate ?? ''),
      render: (text: string) => <span className="text-sm text-[#1A2332]">{formatDateUTC(text)}</span>,
    },
    {
      title: 'FINANCE STATUS',
      dataIndex: 'financeStatus',
      key: 'financeStatus',
      sortIcon: renderChevronSortIcon,
      sorter: (a, b) => (a.financeStatus ?? '').localeCompare(b.financeStatus ?? ''),
      render: (status: string) => (
        <StatusTag status={normalizeStatus(status)} variant="dot" />
      ),
    },
    {
      title: 'LAST MODIFIED',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      sortIcon: renderChevronSortIcon,
      sorter: (a, b) => (a.updatedAt ?? a.lastModified ?? '').localeCompare(b.updatedAt ?? b.lastModified ?? ''),
      render: (text: string, record) => (
        <span className="text-sm text-[#1A2332]">
          {formatDateTimeUTC24(text || record.lastModified || '')}
        </span>
      ),
    },
  ]
}
