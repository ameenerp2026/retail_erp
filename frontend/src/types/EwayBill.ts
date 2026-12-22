export type EWayBillTransportMode = { value: 'road' | 'rail' | 'air' | 'ship'; label: string }

export type EWayBillValidityRule = {
  id: string
  distance: string
  validity: string
}

export type EWayBillSellerGstProfile = {
  id: number
  gstin: string
  label: string
  legalName: string | null
  stateCode: string | null
  status: string
  registrationType: string
}

export type EWayBillHsnCode = {
  id: number
  code: string
  label: string
  gstRate: number | null
}

export type EWayBillFormOptions = {
  transportModes: EWayBillTransportMode[]
  validityRules: EWayBillValidityRule[]
  complianceNotice: string
  sellerGstProfiles: EWayBillSellerGstProfile[]
  hsnCodes: EWayBillHsnCode[]
}

export type CreateEWayBillPayload = {
  transactionType: 'outward' | 'inward'
  supplyType: 'b2b' | 'b2c' | 'd2c'
  documentDate: string // ISO date, e.g. "2026-09-08"
  sellerGstProfileId: number
  fromPin?: string
  fromCity?: string
  toGstin: string
  toLegalName?: string
  toPin?: string
  toCity?: string
  hsnCode: string
  taxableValue: number
  vehicleNumber: string
  transportMode: 'road' | 'rail' | 'air' | 'ship'
  distanceKm: number
}

/** The saved draft. Prisma decimals arrive as strings. */
export type EWayBillCreateResult = {
  id: number
  documentNumber: string
  documentDate: string
  supplyType: string
  toGstin: string
  toLegalName: string | null
  fromCity: string | null
  toCity: string | null
  hsnCode: string
  taxableValue: string | number
  vehicleNumber: string
  distanceKm: number
  validUntil: string
  seller: { gstin: string }
}
