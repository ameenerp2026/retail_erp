import { FinanceStatus, type Prisma } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { accountingYearWhere, getDataAccess } from '../../../utils/admin/securities/dataAccess.js'
import { formatPeriodLabel, toUtcDateOnly } from './AccountingYear.service.js'

export interface FinanceMonthFilters {
  fy?: string
  organization?: string
  status?: string
  search?: string
  accountingYearId?: number
}

export interface FinanceMonthActivityFilters extends FinanceMonthFilters {
  financeMonthId?: number
}

const monthInclude = {
  accountingYear: {
    select: {
      id: true,
      yearName: true,
      createdBy: {
        select: {
          id: true,
          name: true,
          organizationGroupId: true,
          organizationUnitId: true,
          organizationGroup: {
            select: { id: true, shortName: true, companyName: true },
          },
          organizationUnit: {
            select: { id: true, organizationUnit: true },
          },
        },
      },
    },
  },
  auditLogs: {
    select: {
      id: true,
      financeMonthId: true,
      action: true,
      createdAt: true,
      performedBy: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.FinanceMonthInclude

function normalizeFyKey(value?: string | null): string {
  if (!value) return ''
  return value.toUpperCase().replace(/\s+/g, '').replace(/^FY/, '').trim()
}

function deriveFyFromDate(date: Date): string {
  const utc = toUtcDateOnly(date)
  const year = utc.getUTCFullYear()
  const month = utc.getUTCMonth() // 0-indexed (3 = April)
  const startYear = month >= 3 ? year : year - 1
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`
}

function parseFyRange(fy: string): { fromDate: Date; toDate: Date; yearName: string } | null {
  const match = fy.match(/(\d{4})\s*[-–]\s*(\d{2}|\d{4})/)
  if (!match) return null
  const startYear = Number(match[1])
  const endPart = match[2]
  const endYear = endPart.length === 2 ? Math.floor(startYear / 100) * 100 + Number(endPart) : Number(endPart)
  if (!Number.isInteger(startYear) || !Number.isInteger(endYear)) return null

  return {
    yearName: `FY ${startYear}-${String(endYear).slice(-2)}`,
    fromDate: new Date(Date.UTC(startYear, 3, 1)),
    toDate: new Date(Date.UTC(endYear, 2, 31)),
  }
}

function matchesFy(rowFy: string, filterFy?: string): boolean {
  if (!filterFy || filterFy.toLowerCase() === 'all' || filterFy.toLowerCase() === 'all fy') {
    return true
  }
  const normRow = normalizeFyKey(rowFy)
  const normFilter = normalizeFyKey(filterFy)
  if (!normFilter) return true
  if (normRow === normFilter) return true

  const rowRange = parseFyRange(rowFy)
  const filterRange = parseFyRange(filterFy)
  if (rowRange && filterRange) {
    return rowRange.yearName === filterRange.yearName
  }
  return normRow.includes(normFilter)
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '""'
  return `"${String(value).replace(/"/g, '""')}"`
}

function formatDateIso(date: Date): string {
  return toUtcDateOnly(date).toISOString()
}

function formatFinanceMonthRow(row: Prisma.FinanceMonthGetPayload<{ include: typeof monthInclude }>) {
  const startDate = toUtcDateOnly(row.startDate)
  const endDate = toUtcDateOnly(row.endDate)
  const fy = deriveFyFromDate(startDate)
  const creator = row.accountingYear?.createdBy
  const organizationUnitName = creator?.organizationUnit?.organizationUnit ?? null
  const organizationGroupName = creator?.organizationGroup?.companyName ?? null
  const organization =
    organizationUnitName ||
    organizationGroupName ||
    creator?.organizationGroup?.shortName ||
    null

  return {
    id: row.id,
    period: formatPeriodLabel(startDate),
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    financeStatus: row.financeStatus,
    accountingYearId: row.accountingYearId,
    accountingYearName: row.accountingYear?.yearName ?? fy,
    fy,
    organization,
    organizationId: creator?.organizationUnitId ?? creator?.organizationGroupId ?? null,
    organizationGroupName,
    organizationUnitName,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    auditLogs: (row.auditLogs ?? []).map((log) => ({
      id: log.id,
      financeMonthId: log.financeMonthId,
      action: log.action,
      performedBy: log.performedBy?.name ?? 'System',
      createdAt: log.createdAt,
    })),
  }
}

function applyFinanceMonthFilters(
  rows: ReturnType<typeof formatFinanceMonthRow>[],
  filters?: FinanceMonthFilters,
) {
  if (!filters) return rows

  const { fy, organization, status, search, accountingYearId } = filters
  const orgNeedle = organization?.trim().toLowerCase() ?? ''
  const statusNeedle = status?.trim().toLowerCase() ?? ''
  const searchNeedle = search?.trim().toLowerCase() ?? ''

  return rows.filter((row) => {
    if (accountingYearId && row.accountingYearId !== accountingYearId) {
      return false
    }

    if (fy && !matchesFy(row.fy, fy) && !matchesFy(row.accountingYearName, fy)) {
      return false
    }

    if (orgNeedle && orgNeedle !== 'all' && orgNeedle !== 'organization') {
      const candidates = [
        row.organization,
        row.organizationGroupName,
        row.organizationUnitName,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase())
      if (!candidates.some((c) => c === orgNeedle || c.includes(orgNeedle))) {
        return false
      }
    }

    if (statusNeedle && statusNeedle !== 'all' && statusNeedle !== 'all status') {
      if (String(row.financeStatus).toLowerCase() !== statusNeedle) {
        return false
      }
    }

    if (searchNeedle) {
      const haystacks = [row.period, row.fy, row.accountingYearName, row.organization]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase())
      if (!haystacks.some((h) => h.includes(searchNeedle))) {
        return false
      }
    }

    return true
  })
}

export const getFinanceMonths = async (userId: number, filters?: FinanceMonthFilters) => {
  const rows = await prisma.financeMonth.findMany({
    where: { accountingYear: { is: accountingYearWhere(await getDataAccess(userId)) } },
    include: monthInclude,
    orderBy: { startDate: 'desc' },
  })

  const formatted = rows
    .map(formatFinanceMonthRow)
    .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())

  return applyFinanceMonthFilters(formatted, filters)
}

export const getFinanceMonthsByYear = async (accountingYearId: number, userId: number) => {
  const rows = await prisma.financeMonth.findMany({
    where: {
      accountingYearId,
      accountingYear: { is: accountingYearWhere(await getDataAccess(userId)) },
    },
    include: monthInclude,
    orderBy: { startDate: 'asc' },
  })

  return rows
    .map(formatFinanceMonthRow)
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
}

export const getFinanceActivity = async (userId: number, filters?: FinanceMonthActivityFilters) => {
  const access = await getDataAccess(userId)
  let matchingIds: number[] | undefined

  if (filters?.financeMonthId) {
    matchingIds = [filters.financeMonthId]
  } else if (
    filters &&
    (filters.fy || filters.organization || filters.status || filters.search || filters.accountingYearId)
  ) {
    const months = await getFinanceMonths(userId, filters)
    matchingIds = months.map((m) => m.id)
    if (matchingIds.length === 0) return []
  }

  const logs = await prisma.financeMonthAudit.findMany({
    where: {
      ...(matchingIds ? { financeMonthId: { in: matchingIds } } : {}),
      financeMonth: { accountingYear: { is: accountingYearWhere(access) } },
    },
    include: {
      performedBy: { select: { name: true } },
      financeMonth: {
        include: {
          accountingYear: { select: { yearName: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return logs.map((log) => ({
    id: log.id,
    financeMonthId: log.financeMonthId,
    period: formatPeriodLabel(log.financeMonth.startDate),
    fy: deriveFyFromDate(log.financeMonth.startDate),
    action: log.action,
    performedBy: log.performedBy?.name ?? 'System',
    createdAt: log.createdAt,
  }))
}

export const syncFinanceMonthsForFy = async (
  userId: number,
  input: { fy?: string; accountingYearId?: number } = {},
) => {
  const access = await getDataAccess(userId)
  const yearScope = accountingYearWhere(access)

  return prisma.$transaction(async (tx) => {
    let targetYears: { id: number; yearName: string; fromDate: Date; toDate: Date }[] = []

    if (input.accountingYearId) {
      const year = await tx.accountingYear.findFirst({
        where: { id: input.accountingYearId, ...yearScope },
      })
      if (!year) {
        const err = new Error('Accounting year not found.') as Error & { statusCode?: number }
        err.statusCode = 404
        throw err
      }
      targetYears = [year]
    } else if (input.fy && input.fy.toLowerCase() !== 'all' && input.fy.toLowerCase() !== 'all fy') {
      const allYears = await tx.accountingYear.findMany({ where: yearScope })
      const matched = allYears.filter((y) => matchesFy(y.yearName, input.fy))
      if (matched.length > 0) {
        targetYears = matched
      } else {
        const parsed = parseFyRange(input.fy)
        if (!parsed) {
          const err = new Error('Invalid financial year format. Expected e.g. FY 2025-26.') as Error & {
            statusCode?: number
          }
          err.statusCode = 400
          throw err
        }
        const createdYear = await tx.accountingYear.create({
          data: {
            yearName: parsed.yearName,
            fromDate: parsed.fromDate,
            toDate: parsed.toDate,
            createdById: userId,
          },
        })
        targetYears = [createdYear]
      }
    } else {
      targetYears = await tx.accountingYear.findMany({ where: yearScope })
    }

    let created = 0
    let updated = 0

    for (const year of targetYears) {
      const fromDate = toUtcDateOnly(year.fromDate)
      const toDate = toUtcDateOnly(year.toDate)
      const existingMonths = await tx.financeMonth.findMany({
        where: { accountingYearId: year.id },
      })

      const byPeriod = new Map<string, (typeof existingMonths)[number]>()
      for (const m of existingMonths) {
        byPeriod.set(formatPeriodLabel(m.startDate), m)
      }

      let current = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), 1))
      while (current <= toDate) {
        const y = current.getUTCFullYear()
        const m = current.getUTCMonth()

        const startDate =
          y === fromDate.getUTCFullYear() && m === fromDate.getUTCMonth()
            ? new Date(fromDate.getTime())
            : new Date(Date.UTC(y, m, 1))
        const endDate =
          y === toDate.getUTCFullYear() && m === toDate.getUTCMonth()
            ? new Date(toDate.getTime())
            : new Date(Date.UTC(y, m + 1, 0))

        const period = formatPeriodLabel(startDate)
        const existing = byPeriod.get(period)

        if (existing) {
          const needsUpdate =
            existing.period !== period ||
            existing.startDate.toISOString() !== formatDateIso(startDate) ||
            existing.endDate.toISOString() !== formatDateIso(endDate)

          if (needsUpdate) {
            await tx.financeMonth.update({
              where: { id: existing.id },
              data: { period, startDate, endDate },
            })
            await tx.financeMonthAudit.create({
              data: {
                financeMonthId: existing.id,
                action: 'Period Normalized (Sync FY)',
                performedById: userId,
              },
            })
            updated += 1
          }
        } else {
          const createdMonth = await tx.financeMonth.create({
            data: {
              accountingYearId: year.id,
              period,
              startDate,
              endDate,
              financeStatus: FinanceStatus.Open,
            },
          })
          await tx.financeMonthAudit.create({
            data: {
              financeMonthId: createdMonth.id,
              action: 'Period Generated (Sync FY)',
              performedById: userId,
            },
          })
          created += 1
        }

        current = new Date(Date.UTC(y, m + 1, 1))
      }
    }

    const data = await tx.financeMonth.findMany({
      where: { accountingYear: { is: yearScope } },
      include: monthInclude,
      orderBy: { startDate: 'desc' },
    })

    const formatted = data
      .map(formatFinanceMonthRow)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())

    return {
      syncedYears: targetYears.map((y) => y.yearName),
      created,
      updated,
      syncedAt: new Date().toISOString(),
      data: formatted,
    }
  })
}

const VALID_FINANCE_STATUSES = new Set<string>(['Open', 'Closed', 'Provisional'])

export const createFinanceMonthAdjustment = async (
  userId: number,
  input: {
    financeMonthId: number
    financeStatus?: string
    reason?: string
    action?: string
  },
) => {
  const access = await getDataAccess(userId)
  const existing = await prisma.financeMonth.findFirst({
    where: {
      id: input.financeMonthId,
      accountingYear: { is: accountingYearWhere(access) },
    },
  })
  if (!existing) {
    const err = new Error('Finance month not found.') as Error & { statusCode?: number }
    err.statusCode = 404
    throw err
  }

  let nextStatus: FinanceStatus | undefined
  if (input.financeStatus !== undefined && input.financeStatus !== '') {
    const normalized =
      input.financeStatus.charAt(0).toUpperCase() +
      input.financeStatus.slice(1).toLowerCase()
    if (!VALID_FINANCE_STATUSES.has(normalized)) {
      const err = new Error(
        'Invalid finance status. Must be Open, Closed, or Provisional.',
      ) as Error & { statusCode?: number }
      err.statusCode = 400
      throw err
    }
    nextStatus = normalized as FinanceStatus
  }

  const trimmedReason = input.reason?.trim() || ''
  const trimmedAction = input.action?.trim() || ''
  const auditAction =
    trimmedAction ||
    (nextStatus && trimmedReason
      ? `Adjustment (${nextStatus}): ${trimmedReason}`
      : nextStatus
        ? `Status adjusted to ${nextStatus}`
        : trimmedReason
          ? `Adjustment: ${trimmedReason}`
          : 'Manual Adjustment Posted')

  return prisma.$transaction(async (tx) => {
    const updatedMonth = await tx.financeMonth.update({
      where: { id: input.financeMonthId },
      data: {
        ...(nextStatus ? { financeStatus: nextStatus } : {}),
        updatedAt: new Date(),
      },
      include: monthInclude,
    })

    const audit = await tx.financeMonthAudit.create({
      data: {
        financeMonthId: input.financeMonthId,
        action: auditAction,
        performedById: userId,
      },
      include: {
        performedBy: { select: { name: true } },
      },
    })

    return {
      period: formatFinanceMonthRow(updatedMonth),
      audit: {
        id: audit.id,
        financeMonthId: audit.financeMonthId,
        action: audit.action,
        performedBy: audit.performedBy?.name ?? 'System',
        createdAt: audit.createdAt,
      },
    }
  })
}

export const exportFinanceMonthsCsv = async (userId: number, filters?: FinanceMonthFilters): Promise<string> => {
  const rows = await getFinanceMonths(userId, filters)
  const headers = [
    'Period',
    'Financial Year',
    'Organization',
    'Start Date',
    'End Date',
    'Finance Status',
    'Last Modified',
  ]

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [
        row.period,
        row.fy,
        row.organization ?? '',
        row.startDate.slice(0, 10),
        row.endDate.slice(0, 10),
        row.financeStatus,
        row.updatedAt instanceof Date
          ? row.updatedAt.toISOString()
          : String(row.updatedAt),
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ]

  return lines.join('\n')
}
