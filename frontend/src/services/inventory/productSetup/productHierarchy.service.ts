import apiClient from '@/services/apiClient'
import type {
  CreateHierarchyInput,
  HierarchyMutationResponse,
  HierarchyNode,
  UpdateHierarchyInput,
} from '../../../types/inventory/productSetup/productHierarchy.types'

type ApiResponse<T> = {
  message: string
  data: T
}

const PRODUCT_HIERARCHY_PATH = '/api/productSetup/product-hierarchy'


export const getTree = async (): Promise<HierarchyNode[]> => {
  const response = await apiClient.get<ApiResponse<HierarchyNode[]>>(
    PRODUCT_HIERARCHY_PATH,
  )
  return response.data.data
}

export const create = async (
  input: CreateHierarchyInput,
): Promise<HierarchyMutationResponse<HierarchyNode>> => {
  const response = await apiClient.post<ApiResponse<HierarchyNode>>(
    PRODUCT_HIERARCHY_PATH,
    input,
  )
  return response.data
}

export const update = async (
  id: number,
  input: UpdateHierarchyInput,
): Promise<HierarchyMutationResponse<HierarchyNode>> => {
  const response = await apiClient.put<ApiResponse<HierarchyNode>>(
    `${PRODUCT_HIERARCHY_PATH}/${id}`,
    input,
  )
  return response.data
}

export const move = async (
  id: number,
  newParentId: number,
): Promise<HierarchyMutationResponse<HierarchyNode>> => {
  const response = await apiClient.patch<ApiResponse<HierarchyNode>>(
    `${PRODUCT_HIERARCHY_PATH}/${id}/move`,
    { newParentId },
  )
  return response.data
}
