import type { Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { httpError } from '../../../utils/httpError.js'
import { fieldError } from '../../../utils/apiError.js'
import { archivedName } from '../../../utils/admin/finance/archivedName.js'
import { getDataAccess, ledgerWhere } from '../../../utils/admin/securities/dataAccess.js'
import type { SubLedgerInput } from '../../../validations/admin/finance.validation.js'

const FIXED_TYPES = ['Customer', 'Vendor', 'Employee'] as const

const includeShape = {
  ledger: { select: { id: true, ledgerName: true } },
  subLedgerType: { select: { id: true, typeName: true } },
} satisfies Prisma.SubLedgerInclude

// A sub ledger belongs to whoever can access its parent ledger
const subLedgerWhere = async (userId: number): Promise<Prisma.SubLedgerWhereInput> => ({
  deletedAt: null,
  ledger: { is: await ledgerWhere(await getDataAccess(userId)) },
})

const findAccessibleSubLedger = async (id: number, userId: number) => {
  const subLedger = await prisma.subLedger.findFirst({
    where: { id, ...(await subLedgerWhere(userId)) },
  })
  if (!subLedger) throw httpError(404, 'Sub Ledger not found', { code: 'NOT_FOUND' })
  return subLedger
}

const assertLedgerAccess = async (id: number, userId: number) => {
  const ledger = await prisma.ledger.findFirst({
    where: { AND: [{ id }, await ledgerWhere(await getDataAccess(userId))] },
    select: { id: true },
  })
  if (!ledger) {
    throw fieldError('ledgerId', 'Selected Linked Ledger does not exist', 422, 'INVALID_LEDGER')
  }
}

async function resolveSubLedgerTypeId(typeName: string): Promise<number> {
  const type = await prisma.subLedgerType.findUnique({ where: { typeName } })
  if (!type) {
    throw fieldError(
      'type',
      `Sub Ledger Type "${typeName}" is not set up. Expected one of: ${FIXED_TYPES.join(', ')}`,
      422,
      'INVALID_TYPE',
    )
  }
  return type.id
}

/** Sub ledgers deleted before names were archived still hold their name; free it for reuse. */
const releaseDeletedName = async (
  tx: Prisma.TransactionClient,
  subLedgerName: string,
  ledgerId: number,
) => {
  const deleted = await tx.subLedger.findFirst({
    where: { subLedgerName, ledgerId, deletedAt: { not: null } },
    select: { id: true },
  })
  if (!deleted) return
  await tx.subLedger.update({
    where: { id: deleted.id },
    data: { subLedgerName: archivedName(subLedgerName, deleted.id) },
  })
}

export const subLedgerService = {
  createSubLedger: async (input: SubLedgerInput, userId: number) => {
    await assertLedgerAccess(input.ledgerId, userId)
    const subLedgerTypeId = await resolveSubLedgerTypeId(input.type)

    return prisma.$transaction(async (tx) => {
      await releaseDeletedName(tx, input.subLedgerName, input.ledgerId)
      return tx.subLedger.create({
        data: {
          subLedgerName: input.subLedgerName,
          ledgerId: input.ledgerId,
          subLedgerTypeId,
          balanceType: input.balanceType ?? 'debit',
          openingBalance: input.openingBalance ?? 0,
          creditLimit: input.creditLimit || null,
          status: input.status ?? 'active',
          createdBy: userId,
          updatedBy: userId,
        },
        include: includeShape,
      })
    })
  },

  updateSubLedger: async (id: number, input: SubLedgerInput, userId: number) => {
    const existing = await findAccessibleSubLedger(id, userId)
    await assertLedgerAccess(input.ledgerId, userId)
    const subLedgerTypeId = await resolveSubLedgerTypeId(input.type)

    return prisma.$transaction(async (tx) => {
      await releaseDeletedName(tx, input.subLedgerName, input.ledgerId)
      return tx.subLedger.update({
        where: { id },
        data: {
          subLedgerName: input.subLedgerName,
          ledgerId: input.ledgerId,
          subLedgerTypeId,
          balanceType: input.balanceType ?? existing.balanceType,
          openingBalance: input.openingBalance ?? existing.openingBalance,
          creditLimit: input.creditLimit || null,
          status: input.status ?? existing.status,
          updatedBy: userId,
        },
        include: includeShape,
      })
    })
  },

  // Soft delete
  deleteSubLedger: async (id: number, userId: number) => {
    const existing = await findAccessibleSubLedger(id, userId)
    return prisma.subLedger.update({
      where: { id },
      data: {
        subLedgerName: archivedName(existing.subLedgerName, id),
        deletedAt: new Date(),
        deletedBy: userId,
        status: 'inactive',
      },
    })
  },

  getSubLedgers: async (userId: number) =>
    prisma.subLedger.findMany({
      where: await subLedgerWhere(userId),
      include: includeShape,
      orderBy: { createdAt: 'asc' },
    }),
}
