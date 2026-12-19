import apiClient from '@/services/apiClient'
import type {
  AttributeDefinition,
  AttributeMutationResponse,
  AttributeValue,
  CreatedAttributeDefinition,
  RenameItem,
} from '../../../types/inventory/productSetup/attribute.types'

type ApiResponse<T> = {
  message: string
  data: T
}

const ATTRIBUTE_PATH = '/api/productSetup/product-attribute'

export const getAll = async (): Promise<AttributeDefinition[]> => {
  const response = await apiClient.get<ApiResponse<AttributeDefinition[]>>(ATTRIBUTE_PATH)
  return response.data.data
}

export const createDefinition = async (
  name: string,
): Promise<AttributeMutationResponse<CreatedAttributeDefinition>> => {
  const response = await apiClient.post<ApiResponse<CreatedAttributeDefinition>>(
    ATTRIBUTE_PATH,
    { name },
  )
  return response.data
}

export const addValue = async (
  definitionId: number,
  value: string,
): Promise<AttributeMutationResponse<AttributeValue & { attributeDefinitionId: number }>> => {
  const response = await apiClient.post<
    ApiResponse<AttributeValue & { attributeDefinitionId: number }>
  >(`${ATTRIBUTE_PATH}/${definitionId}/values`, { value })
  return response.data
}

export const renameDefinitions = async (
  items: RenameItem[],
): Promise<AttributeMutationResponse<AttributeDefinition[]>> => {
  const response = await apiClient.put<ApiResponse<AttributeDefinition[]>>(ATTRIBUTE_PATH, {
    items,
  })
  return response.data
}
