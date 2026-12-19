export type HierarchyLevel = 'GROUP' | 'DEPARTMENT' | 'SECTION'

export type HierarchyNode = {
  id: number
  code: string
  name: string
  level: HierarchyLevel
  parentId: number | null
  status: 'ACTIVE' | 'INACTIVE'
  children: HierarchyNode[]
}

export type CreateHierarchyInput = {
  code: string
  name: string
  level: HierarchyLevel
  parentId?: number | null
}

export type UpdateHierarchyInput = { code: string; name: string }

export type HierarchyMutationResponse<T> = {
  message: string
  data: T
}
