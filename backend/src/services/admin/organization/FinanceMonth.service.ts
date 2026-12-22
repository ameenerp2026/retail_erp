import prisma from '../../../config/prisma.js'
import { accountingYearWhere, getDataAccess } from '../../../utils/admin/securities/dataAccess.js'

// export const createFinanceMonth = async (data: any) => {
//   return prisma.financeMonth.create({
//     data: {
//       period: data.period,
//       startDate: new Date(data.startDate),
//       endDate: new Date(data.endDate),
//       financeStatus: data.financeStatus,
//     updatedAt: data.updatedAt
//     },
//   });
// };
export const getFinanceMonths = async (userId: number) => {
  return prisma.financeMonth.findMany({
    where: { accountingYear: { is: accountingYearWhere(await getDataAccess(userId)) } },
    orderBy: { startDate: "desc" },
  });
};

export const getFinanceMonthById = async (accountingYearId: number, userId: number) => {
  return prisma.financeMonth.findMany({
    where: {
      accountingYearId,
      accountingYear: { is: accountingYearWhere(await getDataAccess(userId)) },
    },
    orderBy: {
      startDate: "asc",
    },
  });
};

// export const updateFinanceMonth = async (id: number, data: any) => {
//   return prisma.financeMonth.update({
//     where: { id },
//     data,
//   });
// };

// export const deleteFinanceMonth = async (id: number) => {
//   return prisma.financeMonth.delete({
//     where: { id },
//   });
// };
