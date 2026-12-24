import type { FinancePeriodStatus } from '@/types/finance'

// Shared filter state types/constants, kept in their own module so that
// component files only export components (react-refresh rule).
export type FinanceFilterState = {
  /** Accounting year id, or '' for all years */
  yearId: string
  organization: string
  search: string
  status: 'All' | FinancePeriodStatus
}

export const DEFAULT_FINANCE_FILTERS: FinanceFilterState = {
  yearId: '',
  organization: '',
  search: '',
  status: 'All',
}
