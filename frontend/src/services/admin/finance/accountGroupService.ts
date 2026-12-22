import type { AccountGroupRow, CreateAccountGroupRequest, SubGroup } from '@/types/accountGroup'
import apiClient from '@/services/apiClient'

const API_BASE = '/api/finance/account-groups'

type Envelope<T> = { success: boolean; data: T }

export const accountGroupService = {
  getAll: () => apiClient.get<Envelope<AccountGroupRow[]>>(API_BASE).then((res) => res.data.data),

  getActiveGroups: () =>
    apiClient
      .get<Envelope<AccountGroupRow[]>>(`${API_BASE}?status=active`)
      .then((res) => res.data.data),

  getGroups: () => apiClient.get(`${API_BASE}/groups`).then((res) => res.data.data),

  getSubGroups: (groupId: number) =>
    apiClient
      .get<Envelope<SubGroup[]>>(`${API_BASE}/sub-groups/${groupId}`)
      .then((res) => res.data.data),

  create: (payload: CreateAccountGroupRequest) =>
    apiClient.post(API_BASE, payload).then((res) => res.data),
}
