import type { Request, Response } from "express";
import { ledgerService } from "../../../services/admin/finance/Ledger.service.js";
import { parseId, parseInput, sendError } from "../../../utils/apiError.js";
import { ledgerSchema } from "../../../validations/admin/finance.validation.js";

const KNOWN_ERRORS = {
  P2002: {
    status: 409,
    field: "ledgerName",
    message: "This ledger name already exists in the selected account class",
  },
  P2003: {
    status: 422,
    message:
      "One of the selected references (Account Group, Account Class, Currency, or Org Unit) does not exist",
  },
};

export const createLedgerHandler = async (req: Request, res: Response) => {
  try {
    const data = await ledgerService.createLedger(parseInput(ledgerSchema, req.body), req.user!.id);
    return res.status(201).json({ success: true, message: "Ledger created successfully", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

export const getLedgersHandler = async (req: Request, res: Response) => {
  try {
    const data = await ledgerService.getLedgers(req.user!.id);
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getLedgerByIdHandler = async (req: Request, res: Response) => {
  try {
    const data = await ledgerService.getLedgerById(parseId(req.params.id, "ledger id"), req.user!.id);
    if (!data) return res.status(404).json({ success: false, message: "Ledger not found" });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateLedgerHandler = async (req: Request, res: Response) => {
  try {
    const data = await ledgerService.updateLedger(
      parseId(req.params.id, "ledger id"),
      parseInput(ledgerSchema, req.body),
      req.user!.id,
    );
    return res.status(200).json({ success: true, message: "Ledger updated successfully", data });
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS);
  }
};

export const deleteLedgerHandler = async (req: Request, res: Response) => {
  try {
    await ledgerService.deleteLedger(parseId(req.params.id, "ledger id"), req.user!.id);
    return res.status(200).json({ success: true, message: "Ledger deleted successfully" });
  } catch (error) {
    return sendError(res, error);
  }
};
