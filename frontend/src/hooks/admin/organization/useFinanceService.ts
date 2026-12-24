import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getFinanceData,
  getActivity,
  syncFinanceMonths,
  createFinanceAdjustment,
  type FinanceQueryFilters,
  type FinanceAdjustmentPayload,
  type SyncFinancePayload,
} from '@/services/admin/organization/finance.service'

export const useGetFinanceMonths = (filters?: FinanceQueryFilters) => {
  return useQuery({
    queryKey: ['finance-months', filters ?? null],
    queryFn: () => getFinanceData(filters),
    staleTime: 1000 * 60 * 5,
  })
}

export const useGetFinanceActivity = (filters?: FinanceQueryFilters) => {
  return useQuery({
    queryKey: ['finance-activity', filters ?? null],
    queryFn: () => getActivity(filters),
    staleTime: 1000 * 60 * 5,
  })
}

export const useSyncFinanceMonths = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload?: SyncFinancePayload) => syncFinanceMonths(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance-months'] })
      queryClient.invalidateQueries({ queryKey: ['finance-activity'] })
    },
  })
}

export const useCreateFinanceAdjustment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: FinanceAdjustmentPayload) => createFinanceAdjustment(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance-months'] })
      queryClient.invalidateQueries({ queryKey: ['finance-activity'] })
    },
  })
}
