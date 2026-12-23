import DetailPanel, { type DetailRow } from '@/components/shared/DetailPanel'
import type { FinancePeriod } from '@/types/finance'
import StatusTag, { type StatusType } from '@/components/shared/StatusTags'
import { formatDateUTC, formatDateTimeUTC24 } from '@/utils/dateFormat'
import { toFinanceActivity } from '../financeActivity'

type Props = {
  period: FinancePeriod
  onClose: () => void
}

export default function PeriodDetailPanel({ period, onClose }: Props) {
  const formattedStatus = (period.financeStatus
    ? period.financeStatus.charAt(0).toUpperCase() + period.financeStatus.slice(1).toLowerCase()
    : 'Open') as StatusType

  const rows: DetailRow[] = [
    {
      label: 'Finance Status',
      type: 'badge',
      value: period.financeStatus,
      badgeComponent: <StatusTag status={formattedStatus} />,
    },
    ...(period.fy || period.accountingYear?.yearName
      ? [
          {
            label: 'Financial Year',
            type: 'text' as const,
            value: period.fy || period.accountingYear?.yearName || '',
            textColor: 'text-[#1A2332]',
          },
        ]
      : []),
    ...(period.organization
      ? [
          {
            label: 'Organization',
            type: 'text' as const,
            value: period.organization,
            textColor: 'text-[#1A2332]',
          },
        ]
      : []),
    {
      label: 'Start Date',
      type: 'text',
      value: period.startDate ? formatDateUTC(period.startDate) : '—',
      textColor: 'text-[#1A2332]',
    },
    {
      label: 'End Date',
      type: 'text',
      value: period.endDate ? formatDateUTC(period.endDate) : '—',
      textColor: 'text-[#1A2332]',
    },
    {
      label: 'Last Updated',
      type: 'text',
      value: period.updatedAt
        ? formatDateTimeUTC24(period.updatedAt)
        : period.lastModified
          ? formatDateTimeUTC24(period.lastModified)
          : '—',
      textColor: 'text-[#1A2332]',
    },
  ]

  return (
    <DetailPanel
      title={period.period}
      sectionTitle="Month Details"
      rows={rows}
      activityItems={toFinanceActivity([period])}
      onClose={onClose}
    />
  )
}
