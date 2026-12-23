import type { Request, Response } from "express";
import {
  getFinanceMonths,
  getFinanceMonthsByYear,
  getFinanceActivity,
  syncFinanceMonthsForFy,
  createFinanceMonthAdjustment,
  exportFinanceMonthsCsv,
  type FinanceMonthFilters,
} from "../../../services/admin/organization/FinanceMonth.service.js";
import { parseId, sendError } from "../../../utils/apiError.js";

function parseFilters(query: Request["query"]): FinanceMonthFilters {
  const accountingYearIdRaw = query.accountingYearId ? Number(query.accountingYearId) : undefined;
  return {
    fy: typeof query.fy === "string" ? query.fy : undefined,
    organization: typeof query.organization === "string" ? query.organization : undefined,
    status: typeof query.status === "string" ? query.status : undefined,
    search: typeof query.search === "string" ? query.search : undefined,
    accountingYearId:
      accountingYearIdRaw && Number.isInteger(accountingYearIdRaw) && accountingYearIdRaw > 0
        ? accountingYearIdRaw
        : undefined,
  };
}

export const getFinanceMonthsController = async (req: Request, res: Response) => {
  try {
    const filters = parseFilters(req.query);
    const data = await getFinanceMonths(req.user!.id, filters);
    return res.status(200).json({ message: "Finance months fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getFinanceMonthByIdController = async (req: Request, res: Response) => {
  try {
    const yearId = parseId(req.params.id, "accounting year id");
    const data = await getFinanceMonthsByYear(yearId, req.user!.id);
    if (data.length === 0) return res.status(404).json({ message: "Finance months not found" });
    return res.status(200).json({ message: "Finance months fetched successfully", data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getFinanceActivityController = async (req: Request, res: Response) => {
  try {
    const filters = parseFilters(req.query);
    const financeMonthIdRaw = req.query.financeMonthId
      ? Number(req.query.financeMonthId)
      : undefined;
    const financeMonthId =
      financeMonthIdRaw && Number.isInteger(financeMonthIdRaw) && financeMonthIdRaw > 0
        ? financeMonthIdRaw
        : undefined;

    const activity = await getFinanceActivity(req.user!.id, { ...filters, financeMonthId });
    return res.status(200).json({ message: "Finance activity fetched successfully", data: activity });
  } catch (error) {
    return sendError(res, error);
  }
};

export const syncFinanceMonthsController = async (req: Request, res: Response) => {
  try {
    const { fy, accountingYearId } = req.body ?? {};
    const parsedYearId = accountingYearId ? Number(accountingYearId) : undefined;
    if (
      accountingYearId !== undefined &&
      (!parsedYearId || !Number.isInteger(parsedYearId) || parsedYearId <= 0)
    ) {
      return res.status(400).json({ message: "Invalid accountingYearId" });
    }

    const result = await syncFinanceMonthsForFy(req.user!.id, {
      fy: typeof fy === "string" ? fy : undefined,
      accountingYearId: parsedYearId,
    });

    return res.status(200).json({
      message: `Synced ${result.syncedYears.join(", ") || "accounting years"} (${result.created} created, ${result.updated} updated).`,
      data: result,
    });
  } catch (error: any) {
    if (error?.statusCode === 400 || error?.statusCode === 404) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    return sendError(res, error);
  }
};

export const createFinanceAdjustmentController = async (req: Request, res: Response) => {
  try {
    const { financeMonthId, financeStatus, reason, action } = req.body ?? {};
    const parsedId = Number(financeMonthId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return res.status(400).json({ message: "Valid financeMonthId is required" });
    }

    const result = await createFinanceMonthAdjustment(req.user!.id, {
      financeMonthId: parsedId,
      financeStatus: typeof financeStatus === "string" ? financeStatus : undefined,
      reason: typeof reason === "string" ? reason : undefined,
      action: typeof action === "string" ? action : undefined,
    });

    return res.status(201).json({
      message: "Finance adjustment recorded successfully",
      data: result,
    });
  } catch (error: any) {
    if (error?.statusCode === 400 || error?.statusCode === 404) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    return sendError(res, error);
  }
};

export const exportFinanceMonthsController = async (req: Request, res: Response) => {
  try {
    const filters = parseFilters(req.query);
    const csv = await exportFinanceMonthsCsv(req.user!.id, filters);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="finance-months.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return sendError(res, error);
  }
};
