import prisma from '../../../config/prisma.js'
import { fieldError } from '../../../utils/apiError.js'
import { financialYearOf, nextDocumentNumber, splitGstRate } from '../../../utils/gst.js'
import type { EInvoiceInput } from '../../../validations/admin/gstDocuments.validation.js'
import { getGstRates, getSellerAndHsnOptions, requireSeller } from './gstDocument.service.js'

export const TRANSACTION_TYPES = [
  { value: 'outward', label: 'Outward' },
  { value: 'inward', label: 'Inward' },
] as const

export const SUPPLY_TYPES = [
  { value: 'b2b', label: 'Business to Business' },
  { value: 'b2c', label: 'Business to Consumer' },
  { value: 'd2c', label: 'Direct to Consumer' },
] as const

const priceItems = async (input: EInvoiceInput, sellerGstin: string) => {
  const rates = await getGstRates(input.items.map((item) => item.hsnCode), 'items')
  return input.items.map((item) => {
    const gstRate = rates.get(item.hsnCode)
    if (gstRate === null || gstRate === undefined) {
      throw fieldError('items', `HSN code ${item.hsnCode} has no GST rate. Set the rate first.`)
    }
    return {
      hsnCode: item.hsnCode,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit,
      rate: item.rate ?? item.taxableValue / item.quantity,
      taxableValue: item.taxableValue,
      ...splitGstRate(gstRate, sellerGstin, input.toGstin),
    }
  })
}

export const einvoiceService = {
  getFormOptions: async (userId: number) => ({
    transactionTypes: TRANSACTION_TYPES,
    supplyTypes: SUPPLY_TYPES,
    ...(await getSellerAndHsnOptions(userId)),
  }),

  // Saved as a draft. Nothing is sent to the government's invoice portal, so
  // there is no IRN until such an integration exists.
  createEInvoice: async (input: EInvoiceInput, userId: number) => {
    const seller = await requireSeller(input.sellerGstProfileId, userId)
    const items = await priceItems(input, seller.gstin)
    const financialYear = financialYearOf(input.documentDate)

    // One transaction, so a failed save does not use up a document number
    return prisma.$transaction(async (tx) =>
      tx.eInvoice.create({
        data: {
          documentNumber: await nextDocumentNumber(tx, seller.id, 'einvoice', financialYear),
          documentDate: new Date(input.documentDate),
          transactionType: input.transactionType,
          supplyType: input.supplyType,
          sellerGstProfileId: seller.id,
          fromPin: input.fromPin,
          fromCity: input.fromCity,
          toGstin: input.toGstin,
          toLegalName: input.toLegalName,
          toPin: input.toPin,
          toCity: input.toCity,
          status: 'draft',
          createdBy: userId,
          items: { create: items },
        },
        include: { items: true, seller: true },
      }),
    )
  },
}
