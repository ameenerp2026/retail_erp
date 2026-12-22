import { Status, type Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { fieldError } from '../../../utils/apiError.js'
import { lockInTransaction } from '../../../utils/advisoryLock.js'
import type { AccountGroupInput } from '../../../validations/admin/finance.validation.js'

const includeShape = { group: true, subGroup: true } satisfies Prisma.AccountGroupInclude

export const getGroups = async () =>
  prisma.group.findMany({
    where: { status: Status.active },
    orderBy: { groupName: 'asc' },
  })

export const getSubGroups = async (groupId: number) =>
  prisma.subGroup.findMany({
    where: { groupId, status: Status.active },
    orderBy: { subGroupName: 'asc' },
  })

/** Groups, sub groups and account groups share one AG001, AG002, ... sequence. */
async function generateNextGroupCode(tx: Prisma.TransactionClient): Promise<string> {
  await lockInTransaction(tx, 'finance.group_code')
  const groups = await tx.group.findMany({ select: { groupCode: true } })
  const subGroups = await tx.subGroup.findMany({ select: { subGroupCode: true } })
  const accountGroups = await tx.accountGroup.findMany({ select: { groupCode: true } })

  const highest = [
    ...groups.map((group) => group.groupCode),
    ...subGroups.map((subGroup) => subGroup.subGroupCode),
    ...accountGroups.map((accountGroup) => accountGroup.groupCode),
  ].reduce((max, code) => Math.max(max, Number(code?.match(/^AG(\d+)$/)?.[1] ?? 0)), 0)

  return `AG${String(highest + 1).padStart(3, '0')}`
}

const assertSubGroupInGroup = async (input: AccountGroupInput) => {
  const subGroup = await prisma.subGroup.findUnique({ where: { id: input.subGroupId } })
  if (!subGroup || subGroup.groupId !== input.groupId) {
    throw fieldError('subGroupId', 'Selected Sub Group does not belong to the selected Group')
  }
}

export const createAccountGroup = async (input: AccountGroupInput, userId: number) => {
  await assertSubGroupInGroup(input)
  return prisma.$transaction(async (tx) =>
    tx.accountGroup.create({
      data: {
        rootGroupName: input.rootGroupName,
        groupId: input.groupId,
        subGroupId: input.subGroupId,
        groupCode: await generateNextGroupCode(tx),
        status: input.status ?? Status.active,
        createdBy: userId,
      },
    }),
  )
}

export const updateAccountGroup = async (id: number, input: AccountGroupInput, userId: number) => {
  await assertSubGroupInGroup(input)
  return prisma.accountGroup.update({
    where: { id },
    data: {
      rootGroupName: input.rootGroupName,
      groupId: input.groupId,
      subGroupId: input.subGroupId,
      status: input.status,
      updatedBy: userId,
    },
  })
}

export const getAccountGroups = async () =>
  prisma.accountGroup.findMany({ include: includeShape, orderBy: { createdAt: 'asc' } })

export const getAccountGroupById = async (id: number) =>
  prisma.accountGroup.findUnique({ where: { id }, include: includeShape })

/** Account groups are deactivated, never removed */
export const deleteAccountGroup = async (id: number, userId: number) =>
  prisma.accountGroup.update({
    where: { id },
    data: { status: Status.inactive, updatedBy: userId },
  })

export const activeAccountGroups = async () =>
  prisma.accountGroup.findMany({
    where: { status: Status.active },
    select: { id: true, rootGroupName: true, groupCode: true },
    orderBy: { rootGroupName: 'asc' },
  })
