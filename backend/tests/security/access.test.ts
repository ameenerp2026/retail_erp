import request from 'supertest'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import type { RoleType } from '@prisma/client'
import app from '../../src/app.js'
import prisma from '../../src/config/prisma.js'
import { getJwtSecret } from '../../src/config/jwt.js'

// Two organizations, A and B. Nobody in A may see or change anything in B.
const tag = `access-${Date.now()}`
const password = 'AccessTest123!'
const CODES = [
  'USER_VIEW', 'USER_CREATE', 'USER_EDIT', 'ROLE_VIEW', 'ROLE_CREATE', 'ROLE_EDIT',
  'ROLE_DELETE', 'LEDGER_VIEW', 'LEDGER_CREATE', 'LEDGER_EDIT', 'LEDGER_DELETE',
  'SUB_LEDGER_VIEW', 'GSTIN_VIEW', 'GSTIN_MANAGE', 'BUSINESS_LOCATION_VIEW',
  'BUSINESS_LOCATION_CREATE', 'ACCOUNT_GROUP_VIEW', 'ORG_GROUP_VIEW', 'ORG_UNIT_VIEW',
  'ORG_UNIT_CREATE', 'ORG_UNIT_EDIT', 'AUDIT_LOG_VIEW', 'INVOICE_GENERATOR',
]

const permissionId: Record<string, number> = {}
const createdPermissions: number[] = []
const token = (id: number) => jwt.sign({ id }, getJwtSecret(), { expiresIn: '5m' })
const as = (id: number) => {
  const auth = `Bearer ${token(id)}`
  return {
    get: (url: string) => request(app).get(url).set('Authorization', auth),
    post: (url: string, body: object) => request(app).post(url).set('Authorization', auth).send(body),
    put: (url: string, body: object) => request(app).put(url).set('Authorization', auth).send(body),
    patch: (url: string, body: object) => request(app).patch(url).set('Authorization', auth).send(body),
    delete: (url: string) => request(app).delete(url).set('Authorization', auth),
  }
}

async function createOrg(name: string) {
  const group = await prisma.organizationGroup.create({
    data: {
      shortName: `${tag}-${name}`, financialYear: '2026-27', currency: 'INR', companyName: name,
      cinNumber: 'X', panNumber: 'X', email: 'x@example.com', phoneNumber: '0', address: 'X',
      state: 'X', country: 'IN', pinCode: '0',
    },
  })
  const unit = await prisma.organizationUnit.create({
    data: {
      organizationUnit: `${tag}-${name}-unit`, unitType: 'X', gstIn: 'X', manager: 'X',
      organizationGroupId: group.id, state: 'X', address: 'X',
    },
  })
  return { group, unit }
}

const createRole = (groupId: number, name: string, roleType: RoleType, codes: string[]) =>
  prisma.role.create({
    data: {
      name, roleType, scope: 'GROUP', priority: 1, organizationGroupId: groupId,
      rolePermissions: { create: codes.map((code) => ({ permissionId: permissionId[code] })) },
    },
  })

async function createUser(
  name: string, groupId: number, roleId: number,
  scope: { organizationGroupId: number | null; organizationUnitId: number | null },
) {
  return prisma.user.create({
    data: {
      name, email: `${tag}-${name}@example.com`, password: await bcrypt.hash(password, 4),
      organizationGroupId: groupId, organizationUnitId: scope.organizationUnitId,
      userRoles: { create: { roleId, ...scope } },
    },
  })
}

type Org = Awaited<ReturnType<typeof createOrg>>
let A: Org, B: Org
let roleA: { id: number }, limitedRoleA: { id: number }, roleB: { id: number }
let adminA: { id: number }, limitedA: { id: number }, unitUserA: { id: number }
let adminB: { id: number }, globalAdmin: { id: number }
let ledgerA: { id: number }, ledgerB: { id: number }, ledgerBNoUnit: { id: number }
let gstinB: { id: number }, locationB: { id: number }, yearB: { id: number }
let accountGroup: { id: number; groupId: number; subGroupId: number }, accountClass: { id: number }

beforeAll(async () => {
  for (const code of CODES) {
    const existing = await prisma.permission.findUnique({ where: { code } })
    const permission = existing ?? await prisma.permission.create({
      data: { code, name: code, module: 'Test', screen: 'Test' },
    })
    if (!existing) createdPermissions.push(permission.id)
    permissionId[code] = permission.id
  }

  A = await createOrg('A')
  B = await createOrg('B')
  roleA = await createRole(A.group.id, 'Admin', 'ADMIN', CODES)
  limitedRoleA = await createRole(A.group.id, 'Limited', 'STANDARD', ['ROLE_VIEW', 'ROLE_CREATE', 'ROLE_EDIT', 'USER_CREATE', 'USER_EDIT'])
  roleB = await createRole(B.group.id, 'Admin', 'ADMIN', CODES)

  const groupA = { organizationGroupId: A.group.id, organizationUnitId: null }
  adminA = await createUser('admin-a', A.group.id, roleA.id, groupA)
  limitedA = await createUser('limited-a', A.group.id, limitedRoleA.id, groupA)
  unitUserA = await createUser('unit-a', A.group.id, roleA.id, { organizationGroupId: A.group.id, organizationUnitId: A.unit.id })
  adminB = await createUser('admin-b', B.group.id, roleB.id, { organizationGroupId: B.group.id, organizationUnitId: null })
  globalAdmin = await createUser('global', A.group.id, roleA.id, { organizationGroupId: null, organizationUnitId: null })

  const group = await prisma.group.create({ data: { groupName: tag } })
  const subGroup = await prisma.subGroup.create({ data: { subGroupName: tag, groupId: group.id } })
  accountGroup = await prisma.accountGroup.create({ data: { rootGroupName: tag, groupId: group.id, subGroupId: subGroup.id } })
  accountClass = await prisma.accountClass.create({ data: { className: tag, accountGroupId: accountGroup.id } })
  const ledger = (ledgerName: string, organizationUnitId: number | null, createdBy: number) =>
    prisma.ledger.create({
      data: {
        ledgerName: `${tag}-${ledgerName}`, accountClassId: accountClass.id, accountGroupId: accountGroup.id,
        balanceType: 'debit', organizationUnitId, createdBy,
      },
    })
  ledgerA = await ledger('a', A.unit.id, adminA.id)
  ledgerB = await ledger('b', B.unit.id, adminB.id)
  ledgerBNoUnit = await ledger('b-no-unit', null, adminB.id)

  gstinB = await prisma.gSTIN.create({
    data: { gstin: tag, state: 'X', organizationUnitId: B.unit.id, registrationType: 'REGULAR', createdById: adminB.id },
  })
  locationB = await prisma.businessLocation.create({
    data: {
      locationName: tag, parentOrganizationUnitId: B.unit.id, locationType: 'STORE', businessCategory: 'RETAIL',
      addressLine1: 'X', city: 'X', state: 'X', country: 'IN', pinCode: '0', contactPerson: 'X',
      linkedGSTINId: gstinB.id, registrationType: 'REGULAR',
    },
  })
  yearB = await prisma.accountingYear.create({
    data: { yearName: tag, fromDate: new Date('2026-04-01'), toDate: new Date('2027-03-31'), createdById: adminB.id },
  })
})

afterAll(async () => {
  const groups = [A.group.id, B.group.id]
  const inGroups = { organizationGroupId: { in: groups } }
  const users = (await prisma.user.findMany({ where: inGroups, select: { id: true } })).map((user) => user.id)
  await prisma.accountingYear.deleteMany({ where: { createdById: { in: users } } })
  await prisma.businessLocation.deleteMany({ where: { parentOrganizationUnit: inGroups } })
  await prisma.gSTIN.deleteMany({ where: { organizationUnit: inGroups } })
  await prisma.ledger.deleteMany({ where: { accountClassId: accountClass.id } })
  await prisma.accountClass.delete({ where: { id: accountClass.id } })
  await prisma.accountGroup.delete({ where: { id: accountGroup.id } })
  await prisma.subGroup.delete({ where: { id: accountGroup.subGroupId } })
  await prisma.group.delete({ where: { id: accountGroup.groupId } })
  await prisma.auditLog.deleteMany({ where: { userId: { in: users } } })
  await prisma.user.deleteMany({ where: { id: { in: users } } })
  await prisma.role.deleteMany({ where: inGroups })
  await prisma.organizationUnit.deleteMany({ where: inGroups })
  await prisma.organizationGroup.deleteMany({ where: { id: { in: groups } } })
  await prisma.permission.deleteMany({ where: { id: { in: createdPermissions } } })
  await prisma.$disconnect()
})

describe('sessions', () => {
  it('rejects a missing token and one signed with the old fallback secret', async () => {
    expect((await request(app).get('/api/finance/ledgers')).status).toBe(401)
    const forged = jwt.sign({ id: adminA.id }, 'erp secrete')
    expect((await request(app).get('/api/finance/ledgers').set('Authorization', `Bearer ${forged}`)).status).toBe(401)
  })

  it('has no public registration', async () => {
    expect((await request(app).post('/api/auth/register').send({ name: 'x', email: 'x@example.com', password })).status).toBe(404)
  })

  it('stops a deactivated user logging in or using an existing token', async () => {
    const user = await createUser('inactive', A.group.id, roleA.id, { organizationGroupId: A.group.id, organizationUnitId: null })
    const login = () => request(app).post('/api/auth/login').send({ email: `${tag}-inactive@example.com`, password })
    expect((await login()).status).toBe(200)
    expect((await as(user.id).get('/api/finance/ledgers')).status).toBe(200)

    expect((await as(adminA.id).patch(`/api/securities/users/${user.id}/status`, { isActive: false })).status).toBe(200)
    expect((await login()).status).toBe(403)
    const logged = await prisma.auditLog.findMany({ where: { userId: user.id, module: 'Auth' }, orderBy: { id: 'asc' } })
    expect(logged.map((entry) => entry.action)).toEqual(['LOGIN_SUCCESS', 'LOGIN_FAILED'])
    expect((await as(user.id).get('/api/finance/ledgers')).status).toBe(401)
  })

  it('gives nothing through an inactive role', async () => {
    const role = await createRole(A.group.id, 'Inactive', 'ADMIN', CODES)
    const user = await createUser('inactive-role', A.group.id, role.id, { organizationGroupId: null, organizationUnitId: null })
    await prisma.role.update({ where: { id: role.id }, data: { status: 'INACTIVE' } })
    expect((await as(user.id).get('/api/finance/ledgers')).status).toBe(403)
  })
})

describe('organization isolation', () => {
  const ids = (res: request.Response) => res.body.data.map((row: { id: number }) => row.id)

  it.each([
    ['/api/finance/ledgers', () => [ledgerB.id, ledgerBNoUnit.id]],
    ['/api/securities/users', () => [adminB.id]],
    ['/api/securities', () => [roleB.id]],
    ['/api/gstManagement/gst', () => [gstinB.id]],
    ['/api/organization/businessLocation', () => [locationB.id]],
    ['/api/accountingYear/accounting-Year', () => [yearB.id]],
    ['/api/organization/org-group', () => [B.group.id]],
    ['/api/organizationUnit/org-unit', () => [B.unit.id]],
  ])('%s hides other organizations but not from their owner or a global admin', async (url, hidden) => {
    const [a, b, global] = await Promise.all([adminA, adminB, globalAdmin].map((user) => as(user.id).get(url)))
    expect([a.status, b.status, global.status]).toEqual([200, 200, 200])
    for (const id of hidden()) {
      expect(ids(a)).not.toContain(id)
      expect(ids(b)).toContain(id)
      expect(ids(global)).toContain(id)
    }
  })

  it('hides single records and blocks changes to them', async () => {
    const a = as(adminA.id)
    const body = { ledgerName: 'x', accountClassId: accountClass.id, accountGroupId: accountGroup.id, balanceType: 'debit' }
    expect((await a.get(`/api/finance/ledgers/${ledgerB.id}`)).status).toBe(404)
    expect((await a.put(`/api/finance/ledgers/${ledgerB.id}`, body)).status).toBe(404)
    expect((await a.delete(`/api/finance/ledgers/${ledgerB.id}`)).status).toBe(404)
    expect((await a.get(`/api/securities/users/${adminB.id}`)).status).toBe(404)
    expect((await a.get(`/api/securities/${roleB.id}`)).status).toBe(404)
    expect((await a.get(`/api/accountingYear/accounting-Year/${yearB.id}`)).status).toBe(404)
  })

  it('blocks creating or moving records into another organization', async () => {
    const a = as(adminA.id)
    const ledger = { ledgerName: `${tag}-new`, accountClassId: accountClass.id, accountGroupId: accountGroup.id, balanceType: 'debit' }
    const location = { locationName: 'Shop', parentOrganizationUnitId: A.unit.id, locationType: 'STORE', businessCategory: 'RETAIL', addressLine1: '1 Main Road', city: 'Chennai', state: 'TN', country: 'IN', pinCode: '600001', contactPerson: 'x', registrationType: 'REGULAR' }
    const unit = { name: 'Branch', type: 'Branch', gstin: '33ABCDE1234F1Z5', manager: 'x', state: 'TN', address: 'x', group: B.group.id }
    expect((await a.post('/api/finance/ledgers', { ...ledger, organizationUnitId: B.unit.id })).status).toBe(403)
    expect((await a.post('/api/finance/ledgers', { ...ledger, organizationUnitId: A.unit.id })).status).toBe(201)
    expect((await a.post('/api/gstManagement/gst', { gstin: 'x', state: 'x', registrationType: 'REGULAR', organizationUnit: { connect: { id: B.unit.id } } })).status).toBe(403)
    expect((await a.post('/api/organization/businessLocation', { ...location, linkedGSTINId: gstinB.id })).status).toBe(403)
    expect((await a.post('/api/organization/businessLocation', { ...location, linkedGSTINId: gstinB.id, pinCode: '1', locationType: 'SHOP' })).status).toBe(422)
    expect((await a.post('/api/organizationUnit/org-unit', { ...unit, group: A.group.id, gstin: 'x' })).status).toBe(422)
    expect((await a.post('/api/organizationUnit/org-unit', unit)).status).toBe(403)
    expect((await a.put(`/api/organizationUnit/org-unit/${A.unit.id}`, unit)).status).toBe(403)
  })

  it("does not offer another organization's GSTIN for invoices", async () => {
    const res = await as(adminA.id).get('/api/utilities/e-invoice/form-options')
    if (res.status === 200) {
      expect(res.body.data.sellerGstProfiles.map((g: { id: number }) => g.id)).not.toContain(gstinB.id)
    }
    const { einvoiceService } = await import('../../src/services/admin/utilities/Einvoice.service.js')
    const options = await einvoiceService.getFormOptions(adminA.id)
    expect(options.sellerGstProfiles.map((g) => g.id)).not.toContain(gstinB.id)
  })

  it('limits a unit user to their unit', async () => {
    const res = await as(unitUserA.id).get('/api/finance/ledgers')
    expect(ids(res)).toContain(ledgerA.id)
    expect(ids(res)).not.toContain(ledgerB.id)
  })

  it('shows only audit entries of the same organization', async () => {
    await prisma.auditLog.create({ data: { action: tag, module: 'Test', userId: adminB.id } })
    const res = await as(adminA.id).get('/api/admin/user-logs?limit=100')
    expect(res.status).toBe(200)
    expect(res.body.data.map((log: { userId: number }) => log.userId)).not.toContain(adminB.id)
  })
})

describe('privilege escalation', () => {
  const role = (extra: object) => ({
    name: `Role ${Math.random()}`, roleType: 'STANDARD', scope: 'GROUP', priority: 1,
    organizationGroupId: A.group.id, permissionIds: [], ...extra,
  })
  const newUser = (extra: object) => ({ name: 'New', email: `${tag}-${Math.random()}@example.com`, password, ...extra })

  it('blocks roles above the user, in other groups, or with permissions they lack', async () => {
    const limited = as(limitedA.id)
    expect((await limited.post('/api/securities', role({ roleType: 'SUPER_ADMIN' }))).status).toBe(403)
    expect((await limited.post('/api/securities', role({ organizationGroupId: B.group.id }))).status).toBe(403)
    expect((await limited.post('/api/securities', role({ permissionIds: [permissionId.LEDGER_DELETE] }))).status).toBe(403)
    expect((await limited.post('/api/securities', role({ permissionIds: [permissionId.ROLE_VIEW] }))).status).toBe(201)
  })

  it('blocks raising or cloning a role', async () => {
    const limited = as(limitedA.id)
    expect((await limited.put(`/api/securities/${limitedRoleA.id}`, { roleType: 'SUPER_ADMIN' })).status).toBe(403)
    expect((await limited.put(`/api/securities/${limitedRoleA.id}`, { permissionIds: [permissionId.LEDGER_DELETE] })).status).toBe(403)
    expect((await limited.put(`/api/securities/${limitedRoleA.id}`, { roleType: 'KING' })).status).toBe(400)
    expect((await limited.post(`/api/securities/${roleA.id}/clone`, {})).status).toBe(403)
    expect((await as(adminA.id).delete(`/api/securities/${roleB.id}`)).status).toBe(403)
  })

  it('blocks a unit user from editing group roles', async () => {
    expect((await as(unitUserA.id).put(`/api/securities/${limitedRoleA.id}`, { name: 'x' })).status).toBe(403)
  })

  it('blocks assigning a stronger role to anyone, including yourself', async () => {
    const limited = as(limitedA.id)
    const self = { name: 'limited-a', email: `${tag}-limited-a@example.com`, roleId: roleA.id }
    expect((await limited.post('/api/securities/users', newUser({ roleId: roleA.id }))).status).toBe(403)
    expect((await limited.put(`/api/securities/users/${limitedA.id}`, self)).status).toBe(403)
    expect((await limited.put(`/api/securities/users/${adminA.id}`, { ...self, email: 'taken@example.com' })).status).toBe(403)
    expect((await as(adminA.id).post('/api/securities/users', newUser({ roleId: roleB.id }))).status).toBe(403)
  })

  it('lets an administrator create users in their own group', async () => {
    const res = await as(adminA.id).post('/api/securities/users', newUser({ roleId: limitedRoleA.id, organizationUnitId: A.unit.id }))
    expect(res.status).toBe(201)
    const created = await prisma.user.findUniqueOrThrow({ where: { id: res.body.data.id } })
    expect(created).toMatchObject({ organizationGroupId: A.group.id, organizationUnitId: A.unit.id })
  })

  it('protects the global administrator and keeps their scope on a name change', async () => {
    const edit = { name: 'renamed', email: `${tag}-global@example.com`, roleId: roleA.id }
    expect((await as(adminA.id).put(`/api/securities/users/${globalAdmin.id}`, edit)).status).toBe(403)
    expect((await as(globalAdmin.id).put(`/api/securities/users/${globalAdmin.id}`, edit)).status).toBe(200)
    expect(await prisma.userRole.findFirst({ where: { userId: globalAdmin.id } }))
      .toMatchObject({ organizationGroupId: null, organizationUnitId: null })
  })
})
