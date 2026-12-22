import { CheckCircle2, FileText } from 'lucide-react'
import type { ActivityItem } from '@/components/shared/DetailPanel'
import type { FinancePeriod } from '@/types/finance'
import { formatDateTime } from '@/utils/dateFormat'

const MAX_ITEMS = 8

/** Latest audit entries of the given periods, newest first */
export function toFinanceActivity(periods: FinancePeriod[]): ActivityItem[] {
  return periods
    .flatMap((period) => (period.auditLogs ?? []).map((log) => ({ ...log, period: period.period })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .slice(0, MAX_ITEMS)
    .map((log) => {
      const opened = log.action.includes('Opened')
      return {
        id: log.id,
        title: `${log.action} · ${log.period}`,
        date: formatDateTime(log.createdAt),
        user: log.performedBy.name,
        bgColor: opened ? 'bg-emerald-50' : 'bg-blue-50',
        iconColor: opened ? 'text-emerald-600' : 'text-blue-600',
        icon: opened ? <CheckCircle2 size={14} /> : <FileText size={14} />,
      }
    })
}
