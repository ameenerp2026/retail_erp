import prisma from '../../../config/prisma.js'
import { financialYearOf, nextDocumentNumber } from '../../../utils/gst.js'
import type { EWayBillInput } from '../../../validations/admin/gstDocuments.validation.js'
import { getGstRates, getSellerAndHsnOptions, requireSeller } from './gstDocument.service.js'

export const TRANSPORT_MODES = [
  { value: 'road', label: 'Road' },
  { value: 'rail', label: 'Rail' },
  { value: 'air', label: 'Air' },
  { value: 'ship', label: 'Ship' },
] as const

// Shown in the page's sidebar and used to work out the validity
const VALIDITY_RULES = [
  { id: '1', distance: 'Up to 100 km', maxKm: 100, validityDays: 1 },
  { id: '2', distance: '100 – 300 km', maxKm: 300, validityDays: 3 },
  { id: '3', distance: '300 – 500 km', maxKm: 500, validityDays: 5 },
  { id: '4', distance: '500 – 1000 km', maxKm: 1000, validityDays: 10 },
  { id: '5', distance: 'Above 1000 km', maxKm: Infinity, validityDays: 15 },
] as const

const COMPLIANCE_NOTICE =
  'E-Way Bill is mandatory for inter-state movement of goods worth above ₹50,000.'

const validityDaysFor = (km: number): number =>
  VALIDITY_RULES.find((rule) => km <= rule.maxKm)!.validityDays

export const ewaybillService = {
  getFormOptions: async (userId: number) => ({
    transportModes: TRANSPORT_MODES,
    validityRules: VALIDITY_RULES.map(({ id, distance, validityDays }) => ({
      id,
      distance,
      validity: `${validityDays} day${validityDays > 1 ? 's' : ''}`,
    })),
    complianceNotice: COMPLIANCE_NOTICE,
    ...(await getSellerAndHsnOptions(userId)),
  }),

  // Saved as a draft. Nothing is sent to the government's e-way bill system,
  // so there is no EWB number until such an integration exists.
  createEWayBill: async (input: EWayBillInput, userId: number) => {
    const seller = await requireSeller(input.sellerGstProfileId, userId)
    await getGstRates([input.hsnCode], 'hsnCode')

    const financialYear = financialYearOf(input.documentDate)
    const validUntil = new Date()
    validUntil.setDate(validUntil.getDate() + validityDaysFor(input.distanceKm))

    // One transaction, so a failed save does not use up a document number
    return prisma.$transaction(async (tx) =>
      tx.eWayBill.create({
        data: {
          documentNumber: await nextDocumentNumber(tx, seller.id, 'ewaybill', financialYear),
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
          hsnCode: input.hsnCode,
          taxableValue: input.taxableValue,
          vehicleNumber: input.vehicleNumber,
          transportMode: input.transportMode,
          distanceKm: input.distanceKm,
          validUntil,
          status: 'draft',
          createdBy: userId,
        },
        include: { seller: true },
      }),
    )
  },
}
