import type { Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { httpError } from '../../../utils/httpError.js'
import { lockInTransaction } from '../../../utils/advisoryLock.js'
import type { CurrencyInput } from '../../../validations/admin/finance.validation.js'

const findCurrency = async (id: number) => {
  const currency = await prisma.currency.findFirst({ where: { id, deletedAt: null } })
  if (!currency) throw httpError(404, 'Currency not found', { code: 'NOT_FOUND' })
  return currency
}

// Only one base currency is allowed at a time
const clearOtherBase = async (tx: Prisma.TransactionClient, keepId?: number) => {
  await lockInTransaction(tx, 'finance.base_currency')
  await tx.currency.updateMany({
    where: { isBase: true, ...(keepId ? { NOT: { id: keepId } } : {}) },
    data: { isBase: false },
  })
}

const toData = (input: CurrencyInput) => ({
  currencyCode: input.code,
  currencyName: input.name,
  symbol: input.symbol,
  exchangeRate: input.exchangeRate,
  isBase: input.isBase,
})

export const currencyService = {
  getCurrencies: async () =>
    prisma.currency.findMany({
      where: { deletedAt: null },
      orderBy: [{ isBase: 'desc' }, { currencyCode: 'asc' }],
    }),

  createCurrency: async (input: CurrencyInput, userId: number) =>
    prisma.$transaction(async (tx) => {
      if (input.isBase) await clearOtherBase(tx)

      // Currency codes are fixed, so adding a deleted one again brings it back
      const deleted = await tx.currency.findFirst({
        where: { currencyCode: input.code, deletedAt: { not: null } },
        select: { id: true },
      })
      if (deleted) {
        return tx.currency.update({
          where: { id: deleted.id },
          data: {
            ...toData(input), status: 'active', deletedAt: null, deletedBy: null, updatedBy: userId,
          },
        })
      }
      return tx.currency.create({ data: { ...toData(input), createdBy: userId } })
    }),

  updateCurrency: async (id: number, input: CurrencyInput, userId: number) => {
    const existing = await findCurrency(id)
    if (existing.isBase && !input.isBase) {
      throw httpError(409, 'Set another currency as base first.', { code: 'IS_BASE_CURRENCY' })
    }
    return prisma.$transaction(async (tx) => {
      if (input.isBase) await clearOtherBase(tx, id)
      return tx.currency.update({
        where: { id },
        data: { ...toData(input), updatedBy: userId },
      })
    })
  },

  deleteCurrency: async (id: number, userId: number) => {
    const existing = await findCurrency(id)
    if (existing.isBase) {
      throw httpError(
        409,
        'The base currency cannot be deleted. Set another currency as base first.',
        { code: 'IS_BASE_CURRENCY' },
      )
    }
    const linkedLedgers = await prisma.ledger.count({ where: { currencyId: id, deletedAt: null } })
    if (linkedLedgers > 0) {
      throw httpError(409, 'Currency linked with ledgers. Only deactivation allowed.', {
        code: 'HAS_LINKED_LEDGERS',
      })
    }
    return prisma.currency.update({
      where: { id },
      data: { deletedAt: new Date(), deletedBy: userId, status: 'inactive' },
    })
  },
}
