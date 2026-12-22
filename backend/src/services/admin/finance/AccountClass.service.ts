import type { Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { httpError } from '../../../utils/httpError.js'
import { fieldError } from '../../../utils/apiError.js'
import { archivedName } from '../../../utils/admin/finance/archivedName.js'
import type { AccountClassInput } from '../../../validations/admin/finance.validation.js'

const includeShape = {
  accountGroup: { select: { id: true, rootGroupName: true, groupCode: true } },
  _count: { select: { ledgers: { where: { deletedAt: null } } } },
} satisfies Prisma.AccountClassInclude

const findClass = async (id: number) => {
  const accountClass = await prisma.accountClass.findFirst({ where: { id, deletedAt: null } })
  if (!accountClass) throw httpError(404, 'Account Class not found')
  return accountClass
}

const assertGroupExists = async (accountGroupId: number) => {
  const group = await prisma.accountGroup.findUnique({ where: { id: accountGroupId } })
  if (!group) throw fieldError('accountGroupId', 'Selected Account Group does not exist')
}

/** Classes deleted before names were archived still hold their name; free it for reuse. */
const releaseDeletedName = async (
  tx: Prisma.TransactionClient,
  className: string,
  accountGroupId: number,
) => {
  const deleted = await tx.accountClass.findFirst({
    where: { className, accountGroupId, deletedAt: { not: null } },
    select: { id: true },
  })
  if (!deleted) return
  await tx.accountClass.update({
    where: { id: deleted.id },
    data: { className: archivedName(className, deleted.id) },
  })
}

export const createAccountClass = async (input: AccountClassInput, userId: number) => {
  await assertGroupExists(input.accountGroupId)
  return prisma.$transaction(async (tx) => {
    await releaseDeletedName(tx, input.className, input.accountGroupId)
    return tx.accountClass.create({
      data: {
        className: input.className,
        accountGroupId: input.accountGroupId,
        description: input.description,
        status: input.status ?? 'active',
        createdBy: userId,
      },
      include: includeShape,
    })
  })
}

export const getAccountClasses = async () =>
  prisma.accountClass.findMany({
    where: { deletedAt: null },
    include: includeShape,
    orderBy: { createdAt: 'asc' },
  })

export const getAccountClassById = async (id: number) =>
  prisma.accountClass.findFirst({ where: { id, deletedAt: null }, include: includeShape })

export const updateAccountClass = async (id: number, input: AccountClassInput, userId: number) => {
  const existing = await findClass(id)
  await assertGroupExists(input.accountGroupId)

  // Ledgers store their group too, so moving the class would make them disagree
  if (existing.accountGroupId !== input.accountGroupId) {
    const ledgers = await prisma.ledger.count({ where: { accountClassId: id, deletedAt: null } })
    if (ledgers > 0) {
      throw fieldError(
        'accountGroupId',
        'This class already has ledgers, so its Account Group cannot be changed',
        409,
      )
    }
  }

  return prisma.$transaction(async (tx) => {
    await releaseDeletedName(tx, input.className, input.accountGroupId)
    return tx.accountClass.update({
      where: { id },
      data: {
        className: input.className,
        accountGroupId: input.accountGroupId,
        description: input.description,
        status: input.status ?? existing.status,
        updatedBy: userId,
      },
      include: includeShape,
    })
  })
}

// Soft delete
export const deleteAccountClass = async (id: number, userId: number) => {
  const existing = await findClass(id)
  const ledgers = await prisma.ledger.count({ where: { accountClassId: id, deletedAt: null } })
  if (ledgers > 0) {
    throw httpError(409, 'This account class still has ledgers. Delete or move them first.')
  }
  return prisma.accountClass.update({
    where: { id },
    data: {
      className: archivedName(existing.className, id),
      deletedAt: new Date(),
      deletedBy: userId,
      status: 'inactive',
    },
  })
}

export const getAccountClassesByGroup = async (accountGroupId: number) =>
  prisma.accountClass.findMany({
    where: { accountGroupId, status: 'active', deletedAt: null },
    select: { id: true, className: true },
    orderBy: { className: 'asc' },
  })
