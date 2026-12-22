import prisma from '../../../config/prisma.js'
import { fieldError } from '../../../utils/apiError.js'
import { GSTIN_PATTERN } from '../../../utils/gst.js'
import { findAccessibleGstin, getDataAccess, unitWhere } from '../../../utils/admin/securities/dataAccess.js'

/** Seller GSTINs the user may use, and all HSN codes, for the document forms. */
export const getSellerAndHsnOptions = async (userId: number) => {
  const access = await getDataAccess(userId)
  const [gstins, hsnCodes] = await Promise.all([
    prisma.gSTIN.findMany({
      where: { organizationUnit: { is: unitWhere(access) } },
      select: {
        id: true,
        gstin: true,
        registrationType: true,
        status: true,
        organizationUnit: { select: { organizationUnit: true } },
      },
      orderBy: { gstin: 'asc' },
    }),
    prisma.hsnCode.findMany({
      select: { id: true, code: true, description: true, gstRate: true },
      orderBy: { code: 'asc' },
    }),
  ])

  return {
    sellerGstProfiles: gstins.map((profile) => ({
      id: profile.id,
      gstin: profile.gstin,
      label: profile.gstin,
      legalName: profile.organizationUnit.organizationUnit,
      stateCode: profile.gstin.slice(0, 2),
      status: profile.status,
      registrationType: profile.registrationType,
    })),
    hsnCodes: hsnCodes.map((hsn) => ({
      id: hsn.id,
      code: hsn.code,
      label: hsn.description ? `${hsn.code} — ${hsn.description}` : hsn.code,
      gstRate: hsn.gstRate === null ? null : Number(hsn.gstRate),
    })),
  }
}

export const requireSeller = async (sellerId: number, userId: number) => {
  const seller = await findAccessibleGstin(await getDataAccess(userId), sellerId)
  if (!seller) {
    throw fieldError('sellerGstProfileId', 'Selected From GSTIN does not exist', 422, 'INVALID_SELLER')
  }
  if (!GSTIN_PATTERN.test(seller.gstin)) {
    throw fieldError('sellerGstProfileId', 'Selected From GSTIN is not a valid GSTIN. Correct it first.')
  }
  return seller
}

/** GST rate of each code; fails when a code is unknown. */
export const getGstRates = async (codes: string[], field: string) => {
  const unique = [...new Set(codes)]
  const found = await prisma.hsnCode.findMany({
    where: { code: { in: unique } },
    select: { code: true, gstRate: true },
  })
  const rates = new Map(
    found.map(({ code, gstRate }) => [code, gstRate === null ? null : Number(gstRate)]),
  )
  const unknown = unique.filter((code) => !rates.has(code))
  if (unknown.length > 0) {
    throw fieldError(field, `Unknown HSN code(s): ${unknown.join(', ')}`, 422, 'INVALID_HSN')
  }
  return rates
}
