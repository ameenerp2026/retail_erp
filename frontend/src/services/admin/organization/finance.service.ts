import React from 'react'
import { CheckCircle2, FileText, Clock } from 'lucide-react'
import apiClient from '@/services/apiClient'
import type { FinanceAuditLog, FinancePeriod } from '@/types/finance'
import type { ActivityItem } from '@/components/shared/DetailPanel'
import { formatDateTime24 } from '@/utils/dateFormat'

export type FinanceQueryFilters = {
  fy?: string
  organization?: string
  status?: string
  search?: string
  financeMonthId?: number
}

export type SyncFinancePayload = {
  accountingYearId?: number
  fy?: string
}

export type FinanceAdjustmentPayload = {
  financeMonthId: number
  financeStatus?: 'Open' | 'Closed' | 'Provisional'
  reason?: string
}

export type SyncFinanceResult = {
  syncedYears: string[]
  created: number
  updated: number
  syncedAt: string
  data: FinancePeriod[]
}

export type FinanceActivityItem = ActivityItem & {
  period?: string
  fy?: string
  organization?: string
}

function buildParams(filters?: FinanceQueryFilters): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  if (!filters) return params
  if (filters.fy && filters.fy !== 'All FY') params.fy = filters.fy
  if (filters.organization) params.organization = filters.organization
  if (filters.status && filters.status !== 'All') params.status = filters.status
  if (filters.search?.trim()) params.search = filters.search.trim()
  if (filters.financeMonthId) params.financeMonthId = filters.financeMonthId
  return params
}

function mapAuditToActivityItem(log: FinanceAuditLog): FinanceActivityItem {
  const isClosed = /clos/i.test(log.action)
  const isOpened = /open|generat/i.test(log.action)
  const userName =
    typeof log.performedBy === 'string'
      ? log.performedBy
      : log.performedBy?.name || 'System'
  return {
    id: log.id,
    period: log.period,
    fy: log.fy,
    title: log.period ? `${log.action} (${log.period})` : log.action,
    date: formatDateTime24(log.createdAt),
    user: userName,
    bgColor: isOpened ? 'bg-emerald-50' : isClosed ? 'bg-orange-50' : 'bg-blue-50',
    iconColor: isOpened ? 'text-emerald-600' : isClosed ? 'text-orange-600' : 'text-blue-600',
    icon: React.createElement(
      isOpened ? CheckCircle2 : isClosed ? Clock : FileText,
      { size: 14 },
    ),
  }
}

export const getFinanceData = async (
  filters?: FinanceQueryFilters,
): Promise<FinancePeriod[]> => {
  const response = await apiClient.get<{ data: FinancePeriod[] }>(
    '/api/financeMonth/finance-month',
    { params: buildParams(filters) },
  )
  return response.data.data
}

export const getActivity = async (
  filters?: FinanceQueryFilters,
): Promise<FinanceActivityItem[]> => {
  const response = await apiClient.get<{ data: FinanceAuditLog[] }>(
    '/api/financeMonth/activity',
    { params: buildParams(filters) },
  )
  return (response.data.data ?? []).map(mapAuditToActivityItem)
}

export const syncFinanceMonths = async (
  payload?: SyncFinancePayload,
): Promise<{ message: string; data: SyncFinanceResult }> => {
  const body =
    payload?.accountingYearId !== undefined
      ? { accountingYearId: payload.accountingYearId }
      : payload?.fy && payload.fy !== 'All FY'
        ? { fy: payload.fy }
        : {}
  const response = await apiClient.post('/api/financeMonth/sync-fy', body)
  return response.data
}

export const createFinanceAdjustment = async (
  payload: FinanceAdjustmentPayload,
): Promise<{ message: string; data: { period: FinancePeriod; audit: FinanceAuditLog } }> => {
  const response = await apiClient.post('/api/financeMonth/adjustment', payload)
  return response.data
}

export const financeService = {
  getFinanceData,
  getActivity,
  syncFinanceMonths,
  createFinanceAdjustment,
}
