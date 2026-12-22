import type { Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { accountingYearWhere, getDataAccess } from '../../../utils/admin/securities/dataAccess.js'

const monthInclude = {
  accountingYear: { select: { id: true, yearName: true } },
  auditLogs: {
    select: {
      id: true,
      action: true,
      createdAt: true,
      performedBy: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.FinanceMonthInclude

// Finance months are created together with their accounting year
export const getFinanceMonths = async (userId: number) =>
  prisma.financeMonth.findMany({
    where: { accountingYear: { is: accountingYearWhere(await getDataAccess(userId)) } },
    include: monthInclude,
    orderBy: { startDate: 'desc' },
  })

export const getFinanceMonthsByYear = async (accountingYearId: number, userId: number) =>
  prisma.financeMonth.findMany({
    where: {
      accountingYearId,
      accountingYear: { is: accountingYearWhere(await getDataAccess(userId)) },
    },
    include: monthInclude,
    orderBy: { startDate: 'asc' },
  })
