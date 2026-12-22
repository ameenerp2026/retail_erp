import type { Request, Response } from 'express'
import { subLedgerService } from '../../../services/admin/finance/SubLedger.service.js'
import { parseId, parseInput, sendError } from '../../../utils/apiError.js'
import { subLedgerSchema } from '../../../validations/admin/finance.validation.js'

const KNOWN_ERRORS = {
  P2002: {
    status: 409,
    field: 'subLedgerName',
    message: 'This name already exists under the selected ledger',
  },
}

export const getSubLedgersHandler = async (req: Request, res: Response) => {
  try {
    const data = await subLedgerService.getSubLedgers(req.user!.id)
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendError(res, error)
  }
}

export const createSubLedgerHandler = async (req: Request, res: Response) => {
  try {
    const input = parseInput(subLedgerSchema, req.body)
    const data = await subLedgerService.createSubLedger(input, req.user!.id)
    return res.status(201).json({ success: true, message: 'Sub Ledger created successfully', data })
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS)
  }
}

export const updateSubLedgerHandler = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, 'sub ledger id')
    const input = parseInput(subLedgerSchema, req.body)
    const data = await subLedgerService.updateSubLedger(id, input, req.user!.id)
    return res.status(200).json({ success: true, message: 'Sub Ledger updated successfully', data })
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS)
  }
}

export const deleteSubLedgerHandler = async (req: Request, res: Response) => {
  try {
    await subLedgerService.deleteSubLedger(parseId(req.params.id, 'sub ledger id'), req.user!.id)
    return res.status(200).json({ success: true, message: 'Sub Ledger deleted successfully' })
  } catch (error) {
    return sendError(res, error)
  }
}
