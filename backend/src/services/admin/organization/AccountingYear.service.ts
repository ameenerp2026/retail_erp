import { FinanceStatus } from '@prisma/client';
import prisma from '../../../config/prisma.js'

export const createAccountingYear = async (
  data: any,
  userId: number
) => {
  const job = await prisma.accountingYearGenerationJob.create({
    data: {
      totalPeriods: 12,
      completedPeriods: 0,
      status: "PROCESSING",
    },
  });

  void generateAccountingYearInBackground(
    data,
    userId,
    job.id
  );

  return {
    jobId: job.id,
  };
};

const generateAccountingYearInBackground = async (
  data: any,
  userId: number,
  jobId: string
) => {
  try {
    const fromDate = new Date(data.fromDate);
    const toDate = new Date(data.toDate);

    const startYear = fromDate.getUTCFullYear();
    const endYear = toDate.getUTCFullYear();

    const isCalendarYear =
      fromDate.getUTCMonth() === 0 &&
      fromDate.getUTCDate() === 1 &&
      toDate.getUTCMonth() === 11 &&
      toDate.getUTCDate() === 31 &&
      startYear === endYear;

    const yearName = isCalendarYear
      ? `FY ${startYear}`
      : `FY ${startYear}-${String(endYear).slice(-2)}`;

    const accountingYear = await prisma.accountingYear.create({
      data: {
        yearName,
        fromDate,
        toDate,
        createdById: userId,
      },
    });

    let current = new Date(fromDate);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    while (current <= toDate) {
      let startDate: Date;
      let endDate: Date;

      if (
        current.getFullYear() === fromDate.getFullYear() &&
        current.getMonth() === fromDate.getMonth()
      ) {
        startDate = new Date(fromDate);
      } else {
        startDate = new Date(
          current.getFullYear(),
          current.getMonth(),
          1
        );
      }

      if (
        current.getFullYear() === toDate.getFullYear() &&
        current.getMonth() === toDate.getMonth()
      ) {
        endDate = new Date(toDate);
      } else {
        endDate = new Date(
          current.getFullYear(),
          current.getMonth() + 1,
          0
        );
      }

      const periodStart = new Date(startDate);
      periodStart.setHours(0, 0, 0, 0);

      const periodEnd = new Date(endDate);
      periodEnd.setHours(0, 0, 0, 0);

      const financeStatus =
        periodEnd < today
          ? FinanceStatus.Closed
          : periodStart > today
            ? FinanceStatus.Provisional
            : FinanceStatus.Open;

      await prisma.$transaction(async (tx) => {
        const financeMonth = await tx.financeMonth.create({
          data: {
            accountingYearId: accountingYear.id,
            period: startDate.toLocaleString("default", {
              month: "short",
              year: "numeric",
            }),
            startDate,
            endDate,
            financeStatus,
          },
        });

        await tx.financeMonthAudit.create({
          data: {
            financeMonthId: financeMonth.id,
            action: "Period Generated",
            performedById: userId,
          },
        });

        if (financeStatus === FinanceStatus.Open) {
          await tx.financeMonthAudit.create({
            data: {
              financeMonthId: financeMonth.id,
              action: "Period Opened",
              performedById: userId,
            },
          });
        }
      });

      // Update progress when succeeds.
      await prisma.accountingYearGenerationJob.update({
        where: { id: jobId },
        data: {
          completedPeriods: {
            increment: 1,
          },
        },
      });

      current = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        1
      );
    }

    // Check all 12 periods are closed.
    const allPeriods = await prisma.financeMonth.findMany({
      where: {
        accountingYearId: accountingYear.id,
      },
      select: {
        financeStatus: true,
      },
    });

    const allPeriodsClosed =
      allPeriods.length === 12 &&
      allPeriods.every(
        (period) => period.financeStatus === FinanceStatus.Closed
      );

    if (allPeriodsClosed) {
      await prisma.accountingYear.update({
        where: { id: accountingYear.id },
        data: {
          status: "CLOSED",
          updatedById: userId,
        },
      });
    }

    await prisma.accountingYearGenerationJob.update({
      where: { id: jobId },
      data: {
        status: "COMPLETED",
      },
    });
  } catch (error) {
    console.error("Accounting Year generation failed:", error);

    await prisma.accountingYearGenerationJob.update({
      where: { id: jobId },
      data: {
        status: "FAILED",
        errorMessage:
          error instanceof Error
            ? error.message
            : "Unknown generation error",
      },
    });
  }
};

export const getAccountingYearById = async (id: number) => {
  return prisma.accountingYear.findUnique({
    where: {
      id,
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      financeMonths: {
        include: {
          auditLogs: {
            include: {
              performedBy: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      }
    }
  })
}

export const getAccountingYear = async () => {
  return prisma.accountingYear.findMany({
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true
        }
      },
      financeMonths: {
        include: {
          auditLogs: {
            include: {
              performedBy: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
};


