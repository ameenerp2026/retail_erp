import { FinanceStatus, type Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { fieldError } from '../../../utils/apiError.js'
import { lockInTransaction } from '../../../utils/advisoryLock.js'
import { accountingYearWhere, getDataAccess } from '../../../utils/admin/securities/dataAccess.js'
import type { AccountingYearInput } from '../../../validations/admin/accountingYear.validation.js'

const MONTH_ABBR = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
] as const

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

/** Normalize a Date or ISO date string to UTC midnight (YYYY-MM-DDT00:00:00.000Z). */
export function toUtcDateOnly(value: Date | string): Date {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date value: ${String(value)}`)
  }
  // Recover intended local date when a legacy record was saved at IST midnight (18:30Z).
  if (date.getUTCHours() === 18 && date.getUTCMinutes() === 30) {
    date.setUTCMinutes(date.getUTCMinutes() + 330)
  }
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

/** Format a UTC date as uppercase "MMM-YY" (e.g., "SEP-25", "APR-26"). */
export function formatPeriodLabel(date: Date): string {
  const utc = toUtcDateOnly(date)
  const mon = MONTH_ABBR[utc.getUTCMonth()]
  const yr = String(utc.getUTCFullYear()).slice(-2)
  return `${mon}-${yr}`
}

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
      period: formatPeriodLabel(start),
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
