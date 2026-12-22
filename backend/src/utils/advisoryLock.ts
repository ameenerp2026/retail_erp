import type { Prisma } from "@prisma/client";

/**
 * Makes transactions that use the same name run one after another, so two
 * requests cannot read the same "last number" or both pass an overlap check.
 * Released automatically when the transaction ends.
 */
export const lockInTransaction = async (
  tx: Prisma.TransactionClient,
  name: string,
): Promise<void> => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${name}))`;
};
