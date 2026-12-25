import request from 'supertest'
import jwt from 'jsonwebtoken'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../../../src/app.js'
import prisma from '../../../src/config/prisma.js'
import { getJwtSecret } from '../../../src/config/jwt.js'

const URL = '/api/pos/organisation'
const tag = `pos-org-${Date.now()}`
const PAN = 'AAACS1234K'
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const valid = {
  legalName: 'Sutra Apparel Private Limited', tradeName: 'Sutra', pan: PAN,
  contactEmail: 'accounts@example.com', contactPhone: '98450 12345', financialYearStartMonth: 4,
  addressLine1: 'No. 42, 5th Cross', addressLine2: 'Koramangala', city: 'Bengaluru',
  state: 'KA', pinCode: '560034',
}

const createdPermissions: number[] = []
const legacy = {
  shortName: tag, financialYear: 'April - March', currency: 'INR', companyName: 'Old name',
  cinNumber: '', panNumber: '', email: '', phoneNumber: '', address: 'Old address', state: '',
  country: 'IN', pinCode: '',
}

async function createOrg(name: string, codes: Record<string, number>) {
  const group = await prisma.organizationGroup.create({ data: legacy })
  const unit = await prisma.organizationUnit.create({
    data: { organizationUnit: `${tag}-${name}`, unitType: 'X', gstIn: 'X', manager: 'X', organizationGroupId: group.id, state: 'KA', address: 'X' },
  })
  const user = async (label: string, permissions: string[], unitId: number | null) => {
    const role = await prisma.role.create({
      data: {
        name: `${tag}-${name}-${label}`, roleType: 'STANDARD', scope: 'GROUP', priority: 1, organizationGroupId: group.id,
        rolePermissions: { create: permissions.map((code) => ({ permissionId: codes[code] })) },
      },
    })
    const { id } = await prisma.user.create({
      data: {
        name: `${name} ${label}`, email: `${tag}-${name}-${label}@example.com`, password: 'x', organizationGroupId: group.id,
        userRoles: { create: { roleId: role.id, organizationGroupId: group.id, organizationUnitId: unitId } },
      },
    })
    const auth = `Bearer ${jwt.sign({ id }, getJwtSecret(), { expiresIn: '5m' })}`
    return {
      id,
      get: (url = URL) => request(app).get(url).set('Authorization', auth),
      patch: (body: object, url = URL) => request(app).patch(url).set('Authorization', auth).send(body),
      logo: (data: Buffer, type = 'image/png') =>
        request(app).put(`${URL}/logo`).set('Authorization', auth).set('Content-Type', type).send(data),
    }
  }
  const all = ['ORG_GROUP_VIEW', 'ORG_GROUP_EDIT']
  return {
    group, unit,
    owner: await user('owner', all, null),
    viewer: await user('viewer', ['ORG_GROUP_VIEW'], null),
    unitUser: await user('unit', all, unit.id),
  }
}

type Org = Awaited<ReturnType<typeof createOrg>>
let A: Org, B: Org

const addGstin = (gstin: string) =>
  prisma.gSTIN.create({
    data: { gstin, state: 'KA', organizationUnitId: A.unit.id, registrationType: 'REGULAR', createdById: A.owner.id },
  })

beforeAll(async () => {
  const codes: Record<string, number> = {}
  for (const code of ['ORG_GROUP_VIEW', 'ORG_GROUP_EDIT']) {
    const existing = await prisma.permission.findUnique({ where: { code } })
    const permission = existing ?? await prisma.permission.create({ data: { code, name: code, module: 'Test', screen: 'Test' } })
    if (!existing) createdPermissions.push(permission.id)
    codes[code] = permission.id
  }
  A = await createOrg('A', codes)
  B = await createOrg('B', codes)
})

beforeEach(async () => {
  await prisma.gSTIN.deleteMany({ where: { organizationUnitId: A.unit.id } })
  await prisma.auditLog.deleteMany({ where: { organizationGroupId: { in: [A.group.id, B.group.id] } } })
  await prisma.organizationLogo.deleteMany({ where: { organizationGroupId: A.group.id } })
  await prisma.organizationGroup.update({
    where: { id: A.group.id },
    data: { ...legacy, tradeName: null, addressLine1: null, addressLine2: null, city: null, financialYearStartMonth: 4, planName: null, storeLimit: null },
  })
})

afterAll(async () => {
  const groups = { in: [A.group.id, B.group.id] }
  const inGroups = { organizationGroupId: groups }
  await prisma.auditLog.deleteMany({ where: inGroups })
  await prisma.gSTIN.deleteMany({ where: { organizationUnit: inGroups } })
  await prisma.user.deleteMany({ where: inGroups })
  await prisma.role.deleteMany({ where: inGroups })
  await prisma.organizationUnit.deleteMany({ where: inGroups })
  await prisma.organizationGroup.deleteMany({ where: { id: groups } })
  await prisma.permission.deleteMany({ where: { id: { in: createdPermissions } } })
  await prisma.$disconnect()
})

describe('POS organisation', () => {
  it('needs a login and the right permission', async () => {
    expect((await request(app).get(URL)).status).toBe(401)
    expect((await A.viewer.get()).status).toBe(200)
    expect((await A.viewer.patch(valid)).status).toBe(403)
    expect((await A.viewer.logo(PNG)).status).toBe(403)
  })

  it('lets a user of one unit view the organisation but not change it', async () => {
    expect((await A.unitUser.get()).status).toBe(200)
    expect((await A.unitUser.patch(valid)).status).toBe(403)
    expect((await A.unitUser.logo(PNG)).status).toBe(403)
  })

  it('saves the profile and records what changed', async () => {
    expect((await A.owner.get()).body.data).toMatchObject({ profileComplete: false, addressLine1: 'Old address' })

    const saved = await A.owner.patch(valid)
    expect(saved.status).toBe(200)
    expect(saved.body.data).toMatchObject({ ...valid, contactPhone: '9845012345', profileComplete: true, identityLocked: false })

    const { activity } = saved.body.data
    expect(activity).toHaveLength(1)
    expect(activity[0].userName).toBe('A owner')
    expect(activity[0].changes).toContainEqual({ field: 'Legal name', before: 'Old name', after: valid.legalName })

    const group = await prisma.organizationGroup.findUniqueOrThrow({ where: { id: A.group.id } })
    expect(group.address).toBe('No. 42, 5th Cross, Koramangala, Bengaluru')
  })

  it('records nothing when nothing changed', async () => {
    await A.owner.patch(valid)
    expect((await A.owner.patch(valid)).body.data.activity).toHaveLength(1)
  })

  it('ignores an organisation, plan or store limit sent by the browser', async () => {
    const res = await A.owner.patch({
      ...valid, id: B.group.id, organizationGroupId: B.group.id, planName: 'Free', storeLimit: 99,
    })
    expect(res.body.data).toMatchObject({ planName: null, storeLimit: null })
    const other = await prisma.organizationGroup.findUniqueOrThrow({ where: { id: B.group.id } })
    expect(other.companyName).toBe('Old name')
    expect((await B.owner.get()).body.data.activity).toHaveLength(0)
  })

  it.each([
    ['legalName', ' '], ['legalName', 'x'.repeat(151)], ['pan', 'AAAC1234K'], ['contactEmail', 'nope'],
    ['contactPhone', '12345'], ['financialYearStartMonth', 13], ['addressLine1', ''], ['city', ''],
    ['state', 'Karnataka'], ['pinCode', '056003'],
  ])('rejects %s = %j', async (field, value) => {
    const res = await A.owner.patch({ ...valid, [field]: value })
    expect(res.status).toBe(422)
    expect(Object.keys(res.body.errors)).toEqual([field])
  })

  it('needs the PAN to match every GSTIN, then locks the PAN and legal name', async () => {
    await addGstin(`29${PAN}1Z5`)
    const wrong = await A.owner.patch({ ...valid, pan: 'BBBCS1234K' })
    expect(wrong.status).toBe(422)
    expect(wrong.body.errors.pan).toBeDefined()

    const saved = await A.owner.patch(valid)
    expect(saved.body.data.identityLocked).toBe(true)
    expect(saved.body.data.gstins).toHaveLength(1)

    const renamed = await A.owner.patch({ ...valid, legalName: 'Another name' })
    expect(renamed.status).toBe(422)
    expect(renamed.body.errors.legalName).toBeDefined()
    expect((await A.owner.patch({ ...valid, city: 'Mysuru' })).status).toBe(200)
  })

  it('stores a logo for its own organisation only', async () => {
    expect((await A.owner.get(`${URL}/logo`)).status).toBe(404)
    expect((await A.owner.logo(PNG)).status).toBe(200)

    const logo = await A.owner.get(`${URL}/logo`)
    expect(logo.headers['content-type']).toContain('image/png')
    expect(Buffer.compare(logo.body, PNG)).toBe(0)
    expect((await A.owner.get()).body.data.logoUpdatedAt).toBeTruthy()
    expect((await B.owner.get(`${URL}/logo`)).status).toBe(404)
  })

  it('rejects a logo that is not an image or is over 500 KB', async () => {
    expect((await A.owner.logo(Buffer.from('<svg onload="x">'))).status).toBe(422)
    expect((await A.owner.logo(PNG, 'text/html')).status).toBe(422)
    expect((await A.owner.logo(Buffer.concat([PNG, Buffer.alloc(500 * 1024)]))).status).toBe(413)
  })

  it('asks for the address again after it was changed in the ERP', async () => {
    await A.owner.patch(valid)
    const erp = await A.owner.patch({
      ...legacy, companyName: valid.legalName, panNumber: PAN, address: 'New address', state: 'KA', pinCode: '560034',
    }, `/api/organization/org-group/${A.group.id}`)
    expect(erp.status).toBe(200)
    expect((await A.owner.get()).body.data).toMatchObject({ addressLine1: 'New address', city: null, profileComplete: false })
  })
})
