import {
  MOCK_OPENING_STOCK,
  MOCK_GRNS,
  MOCK_GRN_LINES,
  MOCK_ADJUSTMENTS,
  MOCK_ADJUSTMENT_LINES,
  MOCK_TRANSFERS,
  MOCK_TRANSFER_LINES,
  MOCK_RECEIVABLES,
  MOCK_RECEIVABLE_LINES,
  MOCK_RETURNS_IN,
  MOCK_RETURNS_OUT,
  MOCK_STOCK_COUNTS,
  MOCK_STOCK_COUNT_LINES,
  MOCK_RETURN_RECEIPTS,
  MOCK_OPERATIONS_ACTIVITY,
  MOCK_OPENING_STOCK_LINES,
} from '@/mocks/inventoryOperations.mock'
import { fromMockOrApi } from '@/services/dataSource'

/**
 * Inventory Operations service. Mock-first; swap the API calls in when the
 * backend routes exist (the mock is the fallback, same as other modules).
 */
export const inventoryOperationsService = {
  getOpeningStock: () => fromMockOrApi(MOCK_OPENING_STOCK, async () => MOCK_OPENING_STOCK),
  getOpeningStockLines: () =>
    fromMockOrApi(MOCK_OPENING_STOCK_LINES, async () => MOCK_OPENING_STOCK_LINES),

  getGrns: () => fromMockOrApi(MOCK_GRNS, async () => MOCK_GRNS),
  getGrnLines: () => fromMockOrApi(MOCK_GRN_LINES, async () => MOCK_GRN_LINES),

  getAdjustments: () => fromMockOrApi(MOCK_ADJUSTMENTS, async () => MOCK_ADJUSTMENTS),
  getAdjustmentLines: () =>
    fromMockOrApi(MOCK_ADJUSTMENT_LINES, async () => MOCK_ADJUSTMENT_LINES),

  getTransfers: () => fromMockOrApi(MOCK_TRANSFERS, async () => MOCK_TRANSFERS),
  getTransferLines: () => fromMockOrApi(MOCK_TRANSFER_LINES, async () => MOCK_TRANSFER_LINES),

  getReceivables: () => fromMockOrApi(MOCK_RECEIVABLES, async () => MOCK_RECEIVABLES),
  getReceivableLines: () =>
    fromMockOrApi(MOCK_RECEIVABLE_LINES, async () => MOCK_RECEIVABLE_LINES),

  getReturnsIn: () => fromMockOrApi(MOCK_RETURNS_IN, async () => MOCK_RETURNS_IN),
  getReturnsOut: () => fromMockOrApi(MOCK_RETURNS_OUT, async () => MOCK_RETURNS_OUT),

  getStockCounts: () => fromMockOrApi(MOCK_STOCK_COUNTS, async () => MOCK_STOCK_COUNTS),
  getStockCountLines: () =>
    fromMockOrApi(MOCK_STOCK_COUNT_LINES, async () => MOCK_STOCK_COUNT_LINES),

  getReturnReceipts: () => fromMockOrApi(MOCK_RETURN_RECEIPTS, async () => MOCK_RETURN_RECEIPTS),

  getActivity: () => fromMockOrApi(MOCK_OPERATIONS_ACTIVITY, async () => MOCK_OPERATIONS_ACTIVITY),
}
