import type { Prisma } from '@prisma/client';
import prisma from '../../../config/prisma.js';
import { httpError } from '../../../utils/httpError.js';
import { fieldError } from '../../../utils/apiError.js';
import { lockInTransaction } from '../../../utils/advisoryLock.js';
import { assertUnitAccess, getDataAccess, ledgerWhere } from '../../../utils/admin/securities/dataAccess.js';
import { archivedName } from '../../../utils/admin/finance/archivedName.js';
import type { LedgerInput } from '../../../validations/admin/finance.validation.js';

const listInclude = {
  accountClass: { select: { id: true, className: true } },
  accountGroup: { select: { id: true, rootGroupName: true } },
  currency: { select: { id: true, currencyCode: true, symbol: true } },
} satisfies Prisma.LedgerInclude;

const detailInclude = {
  ...listInclude,
  organizationUnit: { select: { id: true, organizationUnit: true } },
} satisfies Prisma.LedgerInclude;

const findAccessibleLedger = async (id: number, userId: number) => {
  const ledger = await prisma.ledger.findFirst({
    where: { AND: [{ id }, await ledgerWhere(await getDataAccess(userId))] },
  });
  if (!ledger) throw httpError(404, 'Ledger not found', { code: 'NOT_FOUND' });
  return ledger;
};

const validateReferences = async (input: LedgerInput, userId: number) => {
  if (input.organizationUnitId) {
    await assertUnitAccess(await getDataAccess(userId), input.organizationUnitId);
  }
  const accountClass = await prisma.accountClass.findFirst({
    where: { id: input.accountClassId, deletedAt: null },
  });
  if (!accountClass || accountClass.accountGroupId !== input.accountGroupId) {
    throw fieldError(
      'accountClassId',
      'Selected Account Class does not belong to the selected Account Group',
      422,
      'MISMATCHED_GROUP_CLASS',
    );
  }
};

/** Codes run LED-001, LED-002, ... and are compared as numbers, so LED-1000 follows LED-999. */
async function generateLedgerCode(tx: Prisma.TransactionClient): Promise<string> {
  await lockInTransaction(tx, 'finance.ledger_code');
  const [{ last }] = await tx.$queryRaw<{ last: number }[]>`
    SELECT COALESCE(MAX(CAST(SUBSTRING(ledger_code FROM 5) AS INTEGER)), 0) AS last
    FROM finance.ledgers
    WHERE ledger_code ~ '^LED-[0-9]{1,9}$'`;
  return `LED-${String(last + 1).padStart(3, '0')}`;
}

/** Ledgers deleted before names were archived still hold their name; free it for reuse. */
const releaseDeletedName = async (
  tx: Prisma.TransactionClient,
  ledgerName: string,
  accountClassId: number,
) => {
  const deleted = await tx.ledger.findFirst({
    where: { ledgerName, accountClassId, deletedAt: { not: null } },
    select: { id: true },
  });
  if (!deleted) return;
  await tx.ledger.update({
    where: { id: deleted.id },
    data: { ledgerName: archivedName(ledgerName, deleted.id) },
  });
};

export const ledgerService = {
  createLedger: async (input: LedgerInput, userId: number) => {
    await validateReferences(input, userId);

    return prisma.$transaction(async (tx) => {
      await releaseDeletedName(tx, input.ledgerName, input.accountClassId);
      return tx.ledger.create({
        data: {
          ledgerName: input.ledgerName,
          ledgerCode: await generateLedgerCode(tx),
          accountClassId: input.accountClassId,
          accountGroupId: input.accountGroupId,
          balanceType: input.balanceType,
          openingBalance: input.openingBalance ?? 0,
          currencyId: input.currencyId ?? null,
          organizationUnitId: input.organizationUnitId ?? null,
          gstApplicable: input.gstApplicable ?? false,
          status: input.status ?? 'active',
          createdBy: userId,
          updatedBy: userId,
        },
        include: detailInclude,
      });
    });
  },

  getLedgers: async (userId: number) =>
    prisma.ledger.findMany({
      where: await ledgerWhere(await getDataAccess(userId)),
      include: listInclude,
      orderBy: { createdAt: 'asc' },
    }),

  getLedgerById: async (id: number, userId: number) =>
    prisma.ledger.findFirst({
      where: { AND: [{ id }, await ledgerWhere(await getDataAccess(userId))] },
      include: detailInclude,
    }),

  updateLedger: async (id: number, input: LedgerInput, userId: number) => {
    const existing = await findAccessibleLedger(id, userId);
    await validateReferences(input, userId);

    return prisma.$transaction(async (tx) => {
      await releaseDeletedName(tx, input.ledgerName, input.accountClassId);
      return tx.ledger.update({
        where: { id },
        data: {
          ledgerName: input.ledgerName,
          accountClassId: input.accountClassId,
          accountGroupId: input.accountGroupId,
          balanceType: input.balanceType,
          openingBalance: input.openingBalance ?? existing.openingBalance,
          currencyId: input.currencyId ?? null,
          organizationUnitId: input.organizationUnitId ?? null,
          gstApplicable: input.gstApplicable ?? existing.gstApplicable,
          status: input.status ?? existing.status,
          updatedBy: userId,
        },
        include: detailInclude,
      });
    });
  },

  // Soft delete
  deleteLedger: async (id: number, userId: number) => {
    const ledger = await findAccessibleLedger(id, userId);
    const subLedgers = await prisma.subLedger.count({ where: { ledgerId: id, deletedAt: null } });
    if (subLedgers > 0) {
      throw httpError(409, 'This ledger still has sub ledgers. Delete or move them first.');
    }
    return prisma.ledger.update({
      where: { id },
      data: {
        ledgerName: archivedName(ledger.ledgerName, id),
        deletedAt: new Date(),
        deletedBy: userId,
        status: 'inactive',
      },
    });
  },
};
