import { RegistrationType } from '@prisma/client'
import prisma from '../../../config/prisma.js'
import { httpError } from '../../../utils/httpError.js'
import { fieldError } from '../../../utils/apiError.js'
import { GSTIN_PATTERN } from '../../../utils/gst.js'
import { assertUnitAccess, getDataAccess, unitWhere } from '../../../utils/admin/securities/dataAccess.js'

type GstinInput = {
  gstin?: unknown
  state?: unknown
  registrationType?: unknown
  organizationUnit?: { connect?: { id?: unknown } }
}

export const createGST = async (data: GstinInput, userId: number) => {
  // Only the id is taken from the request, never a nested Prisma write
  const organizationUnitId = Number(data.organizationUnit?.connect?.id)
  if (!Number.isInteger(organizationUnitId)) {
    throw httpError(400, 'Organization unit is required')
  }
  await assertUnitAccess(await getDataAccess(userId), organizationUnitId)

  const gstin = String(data.gstin ?? '').trim().toUpperCase()
  if (!GSTIN_PATTERN.test(gstin)) throw fieldError('gstin', 'Enter a valid 15-character GSTIN')
  const state = String(data.state ?? '').trim()
  if (!state) throw fieldError('state', 'State is required')

  const registrationType = Object.values(RegistrationType).find((type) => type === data.registrationType)
  if (!registrationType) throw fieldError('registrationType', 'Select a registration type')

  return prisma.gSTIN.create({
    data: {
      gstin,
      state,
      organizationUnitId,
      registrationType,
      createdById: userId,
    },
  })
}

export const getGSTDetails = async (userId: number) =>
  prisma.gSTIN.findMany({
    where: { organizationUnit: { is: unitWhere(await getDataAccess(userId)) } },
    orderBy: { createdAt: 'desc' },
    include: {
      organizationUnit: { select: { organizationUnit: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  })
