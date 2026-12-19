import axios from 'axios'
import { message } from 'antd'
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  addValue,
  createDefinition,
  getAll,
  renameDefinitions,
} from '@/services/inventory/productSetup/attribute.service'
import type {
  AttributeDefinition,
  AttributeMutationResponse,
  AttributeValue,
  CreatedAttributeDefinition,
  RenameItem,
} from '@/services/inventory/productSetup/attribute.types'

export const ATTRIBUTES_QUERY_KEY = ['attributes']

type ApiErrorResponse = { message?: string; field?: string }

export const getAttributeErrorResponse = (error: unknown): ApiErrorResponse | undefined => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) return error.response?.data
  return undefined
}

const getErrorMessage = (error: unknown): string =>
  getAttributeErrorResponse(error)?.message ?? 'Something went wrong'

export const useAttributes = () => {
  const query = useQuery({
    queryKey: ATTRIBUTES_QUERY_KEY,
    queryFn: getAll,
  })

  useEffect(() => {
    if (query.isError) message.error(getErrorMessage(query.error))
  }, [query.error, query.isError])

  return query
}

const useAttributeMutation = <TInput, TOutput>(
  mutationFn: (input: TInput) => Promise<AttributeMutationResponse<TOutput>>,
) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ATTRIBUTES_QUERY_KEY })
      message.success(response.message)
    },
    onError: (error) => {
      if (!getAttributeErrorResponse(error)?.field) {
        message.error(getErrorMessage(error))
      }
    },
  })
}

export const useCreateDefinition = () =>
  useAttributeMutation<string, CreatedAttributeDefinition>(createDefinition)

export const useAddAttributeValue = () =>
  useAttributeMutation<
    { definitionId: number; value: string },
    AttributeValue & { attributeDefinitionId: number }
  >(({ definitionId, value }) => addValue(definitionId, value))

export const useRenameDefinitions = () =>
  useAttributeMutation<RenameItem[], AttributeDefinition[]>(renameDefinitions)
