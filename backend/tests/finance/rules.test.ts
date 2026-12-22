import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import app from '../../src/app.js'
import prisma from '../../src/config/prisma.js'
import { getJwtSecret } from '../../src/config/jwt.js'
import { buildPeriods } from '../../src/services/admin/organization/AccountingYear.service.js'
import { financialYearOf, splitGstRate, todayInIndia } from '../../src/utils/gst.js'

const tag = `rules-${Date.now()}`
const CODES = [
  'LEDGER_VIEW', 'LEDGER_CREATE', 'LEDGER_EDIT', 'LEDGER_DELETE', 'SUB_LEDGER_VIEW',
  'SUB_LEDGER_CREATE', 'SUB_LEDGER_DELETE', 'ACCOUNT_CLASS_VIEW', 'ACCOUNT_CLASS_CREATE',
  'ACCOUNT_CLASS_EDIT', 'ACCOUNT_CLASS_DELETE', 'ACCOUNT_GROUP_VIEW', 'ACCOUNT_GROUP_CREATE',
  'ACCOUNT_GROUP_EDIT', 'CURRENCY_VIEW', 'CURRENCY_CREATE', 'CURRENCY_EDIT', 'CURRENCY_DELETE',
  'INVOICE_GENERATOR', 'E_WAY_BILL_GENERATOR', 'HIERARCHY_VIEW', 'HIERARCHY_CREATE',
  'ATTRIBUTE_VIEW', 'ATTRIBUTE_CREATE', 'ORG_GROUP_VIEW', 'ORG_GROUP_CREATE', 'ORG_GROUP_EDIT',
]
// 33 = Tamil Nadu, 27 = Maharashtra
const SELLER = '33ABCDE1234F1Z5'
const SAME_STATE = '33PQRST5678K1Z2'
const OTHER_STATE = '27PQRST5678K1Z2'

let auth = ''
const send = (method: 'get' | 'post' | 'put' | 'patch' | 'delete', url: string, body?: object) => {
  const call = request(app)[method](url).set('Authorization', auth)
  return body ? call.send(body) : call
}

let userId: number, groupId: number, sellerId: number
let accountGroup: { id: number; groupId: number; subGroupId: number }
let accountClassId: number

beforeAll(async () => {
  const permissions = []
  for (const code of CODES) {
    permissions.push(
      await prisma.permission.upsert({
        where: { code },
        update: {},
        create: { code, name: code, module: 'Test', screen: 'Test' },
      }),
    )
  }
  const org = await prisma.organizationGroup.create({
    data: {
      shortName: tag, financialYear: '2026-27', currency: 'INR', companyName: tag, cinNumber: 'X',
      panNumber: 'X', email: 'x@example.com', phoneNumber: '0', address: 'X', state: 'X',
      country: 'IN', pinCode: '0',
    },
  })
  groupId = org.id
  const unit = await prisma.organizationUnit.create({
    data: {
      organizationUnit: tag, unitType: 'X', gstIn: SELLER, manager: 'X',
      organizationGroupId: org.id, state: 'X', address: 'X',
    },
  })
  const role = await prisma.role.create({
    data: {
      name: tag, roleType: 'ADMIN', scope: 'GROUP', priority: 1, organizationGroupId: org.id,
      rolePermissions: { create: permissions.map(({ id }) => ({ permissionId: id })) },
    },
  })
  const user = await prisma.user.create({
    data: {
      name: tag, email: `${tag}@example.com`, password: await bcrypt.hash('RulesTest123!', 4),
      organizationGroupId: org.id,
      userRoles: { create: { roleId: role.id, organizationGroupId: org.id } },
    },
  })
  userId = user.id
  auth = `Bearer ${jwt.sign({ id: user.id }, getJwtSecret(), { expiresIn: '5m' })}`

  const group = await prisma.group.create({ data: { groupName: tag, groupCode: `${tag}-g` } })
  const subGroup = await prisma.subGroup.create({
    data: { subGroupName: tag, subGroupCode: `${tag}-s`, groupId: group.id },
  })
  accountGroup = await prisma.accountGroup.create({
    data: { rootGroupName: tag, groupId: group.id, subGroupId: subGroup.id },
  })
  accountClassId = (
    await prisma.accountClass.create({ data: { className: tag, accountGroupId: accountGroup.id } })
  ).id

  await prisma.gSTIN.deleteMany({ where: { gstin: SELLER } })
  sellerId = (
    await prisma.gSTIN.create({
      data: {
        gstin: SELLER, state: 'Tamil Nadu', organizationUnitId: unit.id,
        registrationType: 'REGULAR', createdById: user.id,
      },
    })
  ).id
  await prisma.hsnCode.upsert({
    where: { code: '99990001' }, update: { gstRate: 18 }, create: { code: '99990001', gstRate: 18 },
  })
  await prisma.hsnCode.upsert({
    where: { code: '99990002' }, update: { gstRate: null }, create: { code: '99990002' },
  })
})

afterAll(async () => {
  await prisma.eInvoiceItem.deleteMany({ where: { eInvoice: { sellerGstProfileId: sellerId } } })
  await prisma.eInvoice.deleteMany({ where: { sellerGstProfileId: sellerId } })
  await prisma.eWayBill.deleteMany({ where: { sellerGstProfileId: sellerId } })
  await prisma.documentSequence.deleteMany({ where: { sellerGstinId: sellerId } })
  await prisma.gSTIN.deleteMany({ where: { id: sellerId } })
  await prisma.hsnCode.deleteMany({ where: { code: { in: ['99990001', '99990002'] } } })
  await prisma.subLedger.deleteMany({ where: { createdBy: userId } })
  await prisma.ledger.deleteMany({ where: { createdBy: userId } })
  await prisma.accountClass.deleteMany({ where: { accountGroup: { groupId: accountGroup.groupId } } })
  await prisma.accountGroup.deleteMany({ where: { groupId: accountGroup.groupId } })
  await prisma.subGroup.deleteMany({ where: { groupId: accountGroup.groupId } })
  await prisma.group.deleteMany({ where: { id: accountGroup.groupId } })
  await prisma.currency.deleteMany({ where: { createdBy: userId } })
  await prisma.financeMonthAudit.deleteMany({ where: { performedById: userId } })
  await prisma.accountingYear.deleteMany({ where: { createdById: userId } })
  await prisma.productHierarchy.deleteMany({ where: { organizationGroupId: groupId } })
  await prisma.auditLog.deleteMany({ where: { userId } })
  await prisma.userRole.deleteMany({ where: { userId } })
  await prisma.user.delete({ where: { id: userId } })
  await prisma.rolePermission.deleteMany({ where: { role: { organizationGroupId: groupId } } })
  await prisma.role.deleteMany({ where: { organizationGroupId: groupId } })
  await prisma.organizationUnit.deleteMany({ where: { organizationGroupId: groupId } })
  await prisma.organizationGroup.delete({ where: { id: groupId } })
  await prisma.$disconnect()
})

const ledgerBody = (ledgerName: string, extra: object = {}) => ({
  ledgerName, accountGroupId: accountGroup.id, accountClassId, balanceType: 'debit', ...extra,
})
const createLedger = (name: string, extra?: object) =>
  send('post', '/api/finance/ledgers', ledgerBody(name, extra))
const codeNumber = (code: string) => Number(code.replace('LED-', ''))

describe('ledgers', () => {
  it('keeps numbering after LED-999', async () => {
    const first = (await createLedger(`${tag}-n1`)).body.data
    await prisma.ledger.update({ where: { id: first.id }, data: { ledgerCode: 'LED-99999' } })
    const second = await createLedger(`${tag}-n2`)
    expect(second.status).toBe(201)
    expect(second.body.data.ledgerCode).toBe('LED-100000')
  })

  it('gives different codes to ledgers created at the same time', async () => {
    const results = await Promise.all([1, 2, 3, 4, 5].map((n) => createLedger(`${tag}-same-${n}`)))
    expect(results.map((result) => result.status)).toEqual([201, 201, 201, 201, 201])
    const codes = results.map((result) => codeNumber(result.body.data.ledgerCode))
    expect(new Set(codes).size).toBe(5)
  })

  it.each([
    ['a negative balance', { openingBalance: -5 }],
    ['text as balance', { openingBalance: 'abc' }],
    ['an unknown balance type', { balanceType: 'sideways' }],
    ['a blank name', { ledgerName: '   ' }],
  ])('rejects %s', async (_label, extra) => {
    const res = await createLedger(`${tag}-bad`, extra)
    expect(res.status).toBe(422)
    expect(Object.keys(res.body.errors)).toEqual(Object.keys(extra))
  })

  it('hides a deleted ledger and lets its name be used again', async () => {
    const name = `${tag}-reuse`
    const { id } = (await createLedger(name)).body.data
    expect((await createLedger(name)).status).toBe(409)
    expect((await send('delete', `/api/finance/ledgers/${id}`)).status).toBe(200)

    const list = (await send('get', '/api/finance/ledgers')).body.data
    expect(list.map((ledger: { id: number }) => ledger.id)).not.toContain(id)
    expect((await send('get', `/api/finance/ledgers/${id}`)).status).toBe(404)
    expect((await createLedger(name)).status).toBe(201)
  })

  it('reuses the name of a ledger deleted before names were archived', async () => {
    const name = `${tag}-legacy`
    const { id } = (await createLedger(name)).body.data
    await prisma.ledger.update({ where: { id }, data: { deletedAt: new Date() } })
    expect((await createLedger(name)).status).toBe(201)
  })

  it('does not delete a ledger or class that is still used', async () => {
    const { id } = (await createLedger(`${tag}-parent`)).body.data
    await prisma.subLedgerType.upsert({
      where: { typeName: 'Customer' }, update: {}, create: { typeName: 'Customer' },
    })
    const sub = await send('post', '/api/finance/sub-ledgers', {
      subLedgerName: tag, ledgerId: id, type: 'Customer', creditLimit: '',
    })
    expect(sub.status).toBe(201)
    expect((await send('delete', `/api/finance/ledgers/${id}`)).status).toBe(409)
    expect((await send('delete', `/api/finance/account-class/${accountClassId}`)).status).toBe(409)

    expect((await send('delete', `/api/finance/sub-ledgers/${sub.body.data.id}`)).status).toBe(200)
    expect((await send('get', '/api/finance/sub-ledgers')).body.data).toEqual([])
    expect((await send('delete', `/api/finance/ledgers/${id}`)).status).toBe(200)
  })
})

describe('account classes, groups and currencies', () => {
  it('edits a class with the permission that is seeded', async () => {
    const res = await send('put', `/api/finance/account-class/${accountClassId}`, {
      className: tag, accountGroupId: accountGroup.id, description: 'Changed',
    })
    expect(res.status).toBe(200)
  })

  it('ignores a group code sent by the client', async () => {
    const res = await send('put', `/api/finance/account-groups/${accountGroup.id}`, {
      rootGroupName: tag, groupId: accountGroup.groupId, subGroupId: accountGroup.subGroupId,
      groupCode: 'HACKED',
    })
    expect(res.status).toBe(200)
    expect(res.body.data.groupCode).not.toBe('HACKED')
  })

  it('brings a deleted currency back when it is added again', async () => {
    const code = `T${String(Date.now()).slice(-6)}`
    const body = { code, name: 'Test', symbol: 'T', exchangeRate: 2, isBase: false }
    const { id } = (await send('post', '/api/finance/currencies', body)).body.data
    expect((await send('delete', `/api/finance/currencies/${id}`)).status).toBe(200)
    const again = await send('post', '/api/finance/currencies', { ...body, exchangeRate: 3 })
    expect(again.status).toBe(201)
    expect(Number(again.body.data.exchangeRate)).toBe(3)
  })
})

describe('accounting years', () => {
  const create = (fromDate: string, toDate: string) =>
    send('post', '/api/accountingYear/accounting-Year', { fromDate, toDate })

  it('creates 12 monthly periods with exact dates', async () => {
    const res = await create('2031-04-01', '2032-03-31')
    expect(res.status).toBe(201)
    expect(res.body.data.yearName).toBe('FY 2031-32')
    const months = await prisma.financeMonth.findMany({
      where: { accountingYearId: res.body.data.id }, orderBy: { startDate: 'asc' },
    })
    expect(months).toHaveLength(12)
    expect(months[0].period).toBe('Apr 2031')
    expect(months[10].endDate.toISOString()).toBe('2032-02-29T00:00:00.000Z')
    expect(months[11].endDate.toISOString()).toBe('2032-03-31T00:00:00.000Z')
  })

  it('rejects overlapping, reversed, too long and invalid dates', async () => {
    expect((await create('2032-03-31', '2033-03-30')).status).toBe(409)
    expect((await create('2035-03-31', '2034-04-01')).status).toBe(422)
    expect((await create('2036-04-01', '2039-03-31')).status).toBe(422)
    expect((await create('2036-02-30', '2036-12-31')).status).toBe(422)
    expect((await create('2032-04-01', '2033-03-31')).status).toBe(201)
  })

  it('covers a partial first and last month', () => {
    const periods = buildPeriods(new Date('2026-04-15'), new Date('2026-06-10'))
    expect(periods.map((p) => [p.startDate, p.endDate].map((d) => d.toISOString().slice(0, 10)))).toEqual([
      ['2026-04-15', '2026-04-30'], ['2026-05-01', '2026-05-31'], ['2026-06-01', '2026-06-10'],
    ])
  })
})

describe('e-invoices and e-way bills', () => {
  const invoice = (extra: object = {}) => ({
    transactionType: 'outward', supplyType: 'b2b', documentDate: '2026-05-10',
    sellerGstProfileId: sellerId, toGstin: OTHER_STATE,
    items: [{ hsnCode: '99990001', taxableValue: 1000, cgstRate: 0, sgstRate: 0, igstRate: 1 }],
    ...extra,
  })
  const createInvoice = (extra?: object) => send('post', '/api/utilities/e-invoice', invoice(extra))
  const ratesOf = (body: { data: { items: Record<string, string>[] } }) =>
    ['cgstRate', 'sgstRate', 'igstRate'].map((key) => Number(body.data.items[0][key]))

  it('takes tax from the HSN code, not from the request', async () => {
    const other = await createInvoice()
    expect(other.status).toBe(201)
    expect(ratesOf(other.body)).toEqual([0, 0, 18])
    expect(other.body.data).toMatchObject({ status: 'draft', irn: null })

    const same = await createInvoice({ toGstin: SAME_STATE.toLowerCase() })
    expect(ratesOf(same.body)).toEqual([9, 9, 0])
  })

  it.each([
    ['a malformed GSTIN', { toGstin: '33ABC' }],
    ['a B2B invoice without a GSTIN', { toGstin: 'URP' }],
    ['a future date', { documentDate: '2099-01-01' }],
    ['an HSN code without a rate', { items: [{ hsnCode: '99990002', taxableValue: 10 }] }],
    ['a value above quantity × rate', { items: [{ hsnCode: '99990001', quantity: 1, rate: 5, taxableValue: 10 }] }],
  ])('rejects %s', async (_label, extra) => {
    expect((await createInvoice(extra)).status).toBe(422)
  })

  it('accepts an unregistered consumer', async () => {
    expect((await createInvoice({ supplyType: 'b2c', toGstin: 'URP' })).status).toBe(201)
  })

  it('validates e-way bills the same way', async () => {
    const bill = {
      ...invoice(), hsnCode: '99990001', taxableValue: 1000, vehicleNumber: 'tn01ab1234',
      transportMode: 'road', distanceKm: 250,
    }
    const res = await send('post', '/api/utilities/e-way-bill', bill)
    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ status: 'draft', ewbNumber: null, vehicleNumber: 'TN01AB1234' })
    expect((await send('post', '/api/utilities/e-way-bill', { ...bill, toGstin: 'x' })).status).toBe(422)
    expect((await send('post', '/api/utilities/e-way-bill', { ...bill, distanceKm: 1.5 })).status).toBe(422)
  })

  it('uses the Indian financial year', () => {
    expect(financialYearOf('2026-03-31')).toBe('2025-26')
    expect(financialYearOf('2026-04-01')).toBe('2026-27')
    expect(todayInIndia()).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(splitGstRate(5, SELLER, 'URP')).toEqual({ cgstRate: 2.5, sgstRate: 2.5, igstRate: 0 })
  })
})

describe('server', () => {
  it('serves the product hierarchy and attribute routes', async () => {
    const created = await send('post', '/api/productSetup/product-hierarchy', {
      code: 'ELEC', name: 'Electronics', level: 'GROUP',
    })
    expect(created.status).toBe(201)
    const tree = await send('get', '/api/productSetup/product-hierarchy')
    expect(tree.body.data).toMatchObject([{ code: 'ELEC', children: [] }])
    expect((await send('get', '/api/productSetup/product-attribute')).status).toBe(200)
  })

  it('answers unknown routes and broken JSON without internal details', async () => {
    expect((await request(app).get('/api/nope')).body).toEqual({ success: false, message: 'Route not found' })
    const broken = await request(app)
      .post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":')
    expect(broken.status).toBe(400)
    expect(broken.body).toEqual({ success: false, message: 'Request body is not valid JSON' })
  })

  it('reports health, sends security headers and only allows known origins', async () => {
    const health = await request(app).get('/health').set('Origin', 'https://evil.example')
    expect(health.body).toEqual({ status: 'ok' })
    expect(health.headers['x-powered-by']).toBeUndefined()
    expect(health.headers['x-content-type-options']).toBe('nosniff')
    expect(health.headers['access-control-allow-origin']).toBeUndefined()
    const local = await request(app).get('/health').set('Origin', 'http://localhost:5173')
    expect(local.headers['access-control-allow-origin']).toBe('http://localhost:5173')
  })

  it('blocks repeated failed logins for one account', async () => {
    const attempt = () =>
      request(app).post('/api/auth/login').send({ email: `${tag}@example.com`, password: 'wrong' })
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(401)
    expect((await attempt()).status).toBe(429)
  })
})

describe('organization group', () => {
  const company = {
    shortName: tag, financialYear: 'April - March', currency: 'INR', companyName: `${tag} Ltd`,
    cinNumber: '', panNumber: 'ABCDE1234F', email: '', phoneNumber: '', website: '',
    address: '1 Main Road', state: 'TN', country: 'IN', pinCode: '600001',
  }

  it('saves changes to the company the user belongs to', async () => {
    const saved = await send('patch', `/api/organization/org-group/${groupId}`, company)
    expect(saved.status).toBe(200)

    const list = await send('get', '/api/organization/org-group')
    expect(list.body.data).toHaveLength(1)
    expect(list.body.data[0]).toMatchObject({ id: groupId, companyName: `${tag} Ltd` })
  })

  it('rejects invalid details and ignores fields that are not on the form', async () => {
    const url = `/api/organization/org-group/${groupId}`
    const invalid = await send('patch', url, { ...company, panNumber: 'nope', companyName: ' ' })
    expect(invalid.status).toBe(422)
    expect(Object.keys(invalid.body.errors).sort()).toEqual(['companyName', 'panNumber'])

    const extra = await send('patch', url, { ...company, status: 'LOCKED', id: 999999 })
    expect(extra.status).toBe(200)
    expect(extra.body.data).toMatchObject({ id: groupId, status: 'DRAFT' })
  })
})

describe('finance months', () => {
  it('are listed with their accounting year and history', async () => {
    const year = await prisma.accountingYear.create({
      data: {
        yearName: `${tag} FY`, fromDate: new Date('2031-04-01'), toDate: new Date('2031-04-30'),
        createdById: userId,
        financeMonths: {
          create: {
            period: 'Apr 2031', startDate: new Date('2031-04-01'), endDate: new Date('2031-04-30'),
            auditLogs: { create: { action: 'Period Opened', performedById: userId } },
          },
        },
      },
    })
    const res = await send('get', '/api/financeMonth/finance-month')
    const month = res.body.data.find((m: { accountingYearId: number }) => m.accountingYearId === year.id)
    expect(month.accountingYear.yearName).toBe(`${tag} FY`)
    expect(month.auditLogs[0].action).toBe('Period Opened')
    expect(Object.keys(month.auditLogs[0].performedBy)).toEqual(['name'])
  })
})
