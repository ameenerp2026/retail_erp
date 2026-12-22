import { FinanceStatus, type Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { fieldError } from '../../../utils/apiError.js'
import { lockInTransaction } from '../../../utils/advisoryLock.js'
import { accountingYearWhere, getDataAccess } from '../../../utils/admin/securities/dataAccess.js'
import type { AccountingYearInput } from '../../../validations/admin/accountingYear.validation.js'

const detailInclude = {
  createdBy: { select: { id: true, name: true, email: true } },
  financeMonths: {
    include: {
      auditLogs: {
        include: { performedBy: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  },
} satisfies Prisma.AccountingYearInclude

// Dates are calendar days stored as UTC midnight, so the server's own time
// zone cannot shift a period into the previous or next month.
const toUtcDate = (date: string) => new Date(`${date}T00:00:00.000Z`)

const yearNameOf = (from: Date, to: Date) => {
  const start = from.getUTCFullYear()
  const end = to.getUTCFullYear()
  return start === end ? `FY ${start}` : `FY ${start}-${String(end).slice(-2)}`
}

/** One period per calendar month; the first and last follow the year's own dates. */
export const buildPeriods = (from: Date, to: Date) => {
  const periods: { period: string; startDate: Date; endDate: Date }[] = []
  let start = from
  while (start <= to) {
    const year = start.getUTCFullYear()
    const month = start.getUTCMonth()
    const monthEnd = new Date(Date.UTC(year, month + 1, 0))
    periods.push({
      period: start.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
      startDate: start,
      endDate: monthEnd < to ? monthEnd : to,
    })
    start = new Date(Date.UTC(year, month + 1, 1))
  }
  return periods
}

export const createAccountingYear = async (input: AccountingYearInput, userId: number) => {
  const fromDate = toUtcDate(input.fromDate)
  const toDate = toUtcDate(input.toDate)
  const { organizationGroupId } = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { organizationGroupId: true },
  })

  return prisma.$transaction(async (tx) => {
    await lockInTransaction(tx, `organization.accounting_year.${organizationGroupId}`)
    const overlapping = await tx.accountingYear.findFirst({
      where: {
        createdBy: { organizationGroupId },
        fromDate: { lte: toDate },
        toDate: { gte: fromDate },
      },
      select: { yearName: true },
    })
    if (overlapping) {
      throw fieldError('fromDate', `These dates overlap with ${overlapping.yearName}`, 409)
    }

    return tx.accountingYear.create({
      data: {
        yearName: yearNameOf(fromDate, toDate),
        fromDate,
        toDate,
        createdById: userId,
        financeMonths: {
          create: buildPeriods(fromDate, toDate).map((period) => ({
            ...period,
            financeStatus: FinanceStatus.Open,
            auditLogs: {
              create: [
                { action: 'Period Generated', performedById: userId },
                { action: 'Period Opened', performedById: userId },
              ],
            },
          })),
        },
      },
    })
  })
}

export const getAccountingYearById = async (id: number, userId: number) =>
  prisma.accountingYear.findFirst({
    where: { id, ...accountingYearWhere(await getDataAccess(userId)) },
    include: detailInclude,
  })

export const getAccountingYear = async (userId: number) =>
  prisma.accountingYear.findMany({
    where: accountingYearWhere(await getDataAccess(userId)),
    include: detailInclude,
    orderBy: { createdAt: 'desc' },
  })
