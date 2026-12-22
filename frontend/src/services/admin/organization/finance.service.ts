import apiClient from '@/services/apiClient'
import type { FinancePeriod } from '@/types/finance'

export const getFinanceData = async (): Promise<FinancePeriod[]> => {
  const response = await apiClient.get<{ data: FinancePeriod[] }>('/api/financeMonth/finance-month')
  return response.data.data
}
