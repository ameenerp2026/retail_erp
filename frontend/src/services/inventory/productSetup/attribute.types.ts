export type AttributeValue = { id: number; value: string }

export type AttributeDefinition = {
  id: number
  slot: number
  name: string
  values: AttributeValue[]
}

export type RenameItem = { id: number; name: string }

export type AttributeMutationResponse<T> = {
  message: string
  data: T
}

export type CreatedAttributeDefinition = Pick<AttributeDefinition, 'id' | 'slot' | 'name'>
