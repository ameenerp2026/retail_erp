import axios from 'axios'
import { message } from 'antd'
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  create,
  getTree,
  move,
  update,
} from '@/services/inventory/productSetup/productHierarchy.service'
import type {
  CreateHierarchyInput,
  HierarchyMutationResponse,
  HierarchyNode,
  UpdateHierarchyInput,
} from '@/services/inventory/productSetup/productHierarchy.types'

export const PRODUCT_HIERARCHY_QUERY_KEY = ['productHierarchy']

const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? 'Something went wrong'
  }
  return 'Something went wrong'
}

export const useProductHierarchyTree = () => {
  const query = useQuery({
    queryKey: PRODUCT_HIERARCHY_QUERY_KEY,
    queryFn: getTree,
  })

  useEffect(() => {
    if (query.isError) message.error(getErrorMessage(query.error))
  }, [query.error, query.isError])

  return query
}

const useHierarchyMutation = <TInput,>(
  mutationFn: (input: TInput) => Promise<HierarchyMutationResponse<HierarchyNode>>,
) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: PRODUCT_HIERARCHY_QUERY_KEY })
      message.success(response.message)
    },
    onError: (error) => {
      message.error(getErrorMessage(error))
    },
  })
}

export const useCreateHierarchy = () =>
  useHierarchyMutation<CreateHierarchyInput>(create)

export const useUpdateHierarchy = () =>
  useHierarchyMutation<{ id: number; input: UpdateHierarchyInput }>(({ id, input }) =>
    update(id, input),
  )

export const useMoveHierarchy = () =>
  useHierarchyMutation<{ id: number; newParentId: number }>(({ id, newParentId }) =>
    move(id, newParentId),
  )
