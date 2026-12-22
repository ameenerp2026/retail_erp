import type { Request, Response } from 'express'
import { currencyService } from '../../../services/admin/finance/Currency.service.js'
import { parseId, parseInput, sendError } from '../../../utils/apiError.js'
import { currencySchema } from '../../../validations/admin/finance.validation.js'

const KNOWN_ERRORS = {
  P2002: { status: 409, field: 'code', message: 'This currency code already exists' },
}

export const getCurrenciesHandler = async (_req: Request, res: Response) => {
  try {
    const data = await currencyService.getCurrencies()
    return res.status(200).json({ success: true, data })
  } catch (error) {
    return sendError(res, error)
  }
}

export const createCurrencyHandler = async (req: Request, res: Response) => {
  try {
    const input = parseInput(currencySchema, req.body)
    const data = await currencyService.createCurrency(input, req.user!.id)
    return res.status(201).json({ success: true, message: 'Currency added successfully', data })
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS)
  }
}

export const updateCurrencyHandler = async (req: Request, res: Response) => {
  try {
    const id = parseId(req.params.id, 'currency id')
    const input = parseInput(currencySchema, req.body)
    const data = await currencyService.updateCurrency(id, input, req.user!.id)
    return res.status(200).json({ success: true, message: 'Currency updated successfully', data })
  } catch (error) {
    return sendError(res, error, KNOWN_ERRORS)
  }
}

export const deleteCurrencyHandler = async (req: Request, res: Response) => {
  try {
    await currencyService.deleteCurrency(parseId(req.params.id, 'currency id'), req.user!.id)
    return res.status(200).json({ success: true, message: 'Currency deleted successfully' })
  } catch (error) {
    return sendError(res, error)
  }
}
