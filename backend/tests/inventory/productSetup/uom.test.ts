import request from 'supertest'
import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import app from '../../../src/app.js'
import prisma from '../../../src/config/prisma.js'

const base = '/api/productSetup/uom'
let token: string
let gstUqcId: number

const uomBody = (extra: object = {}) => ({
  shortName: 'PCS', name: 'Pieces', gstUqcId, decimalPlaces: 0, ...extra,
})

beforeEach(async () => { await prisma.uom.deleteMany() })
afterAll(async () => { await prisma.$disconnect() })
beforeAll(async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'test@example.com', password: 'TestPassword123!' })
  token = res.body.token
  if (!token) throw new Error(`Login failed (${res.status}): run tests/seed.ts first`)

  const uqc = await prisma.gstUqc.findFirst({ select: { id: true } })
  if (!uqc) throw new Error('No GST UQC found: apply the migrations to the test database first')
  gstUqcId = uqc.id
})

describe('GET /uom', () => {
  it('returns 401 without a token', async () => {
     const res = await request(app).get(base)
    expect(res.status).toBe(401)
  })
  it('returns 200 with valid token', async()=>{
    const res = await request(app)
    .get(base)
    .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
  })
    it('filters by status', async () => {
    await prisma.uom.createMany({
      data: [
        { shortName: 'PCS', name: 'Pieces', status: 'ACTIVE', gstUqcId, createdById: 1 },
        { shortName: 'BOX', name: 'Box', status: 'INACTIVE', gstUqcId, createdById: 1 },
      ],
    })
    const res = await request(app)
      .get(base)
      .query({ status: 'INACTIVE' })
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0].shortName).toBe('BOX')
})
  // cases 2 to 5: you write them
})

describe('POST /uom', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app)
      .post(base)
      .send(uomBody())
    expect(res.status).toBe(401)
  })

  it('returns 400 when the short name has a digit', async () => {
    const res = await request(app)
      .post(base)
      .set('Authorization', `Bearer ${token}`)
      .send(uomBody({ shortName: 'P1S' }))
    expect(res.status).toBe(400)
  })

  it('returns 400 when the name is only spaces', async () => {
    const res = await request(app)
      .post(base)
      .set('Authorization', `Bearer ${token}`)
      .send(uomBody({ name: '   ' }))
    expect(res.status).toBe(400)
  })

  it('returns 201 and uppercases the short name', async () => {
    const res = await request(app)
      .post(base)
      .set('Authorization', `Bearer ${token}`)
      .send(uomBody({ shortName: 'pcs' }))
    expect(res.status).toBe(201)
    expect(res.body.data.shortName).toBe('PCS')
  })

  it('returns 409 for a duplicate short name', async () => {
    const body = uomBody()
    await request(app).post(base).set('Authorization', `Bearer ${token}`).send(body)
    const res = await request(app).post(base).set('Authorization', `Bearer ${token}`).send(body)
    expect(res.status).toBe(409)
  })
})

describe('PATCH /uom/:id/status', () => {
  it('returns 401 without a token', async () => {
    const res = await request(app)
      .patch(`${base}/1/status`)
      .send({ status: 'INACTIVE' })
    expect(res.status).toBe(401)
  })

  it('returns 200 and changes the status', async () => {
    const uom = await prisma.uom.create({
      data: { shortName: 'PCS', name: 'Pieces', status: 'ACTIVE', gstUqcId, createdById: 1 },
    })
    const res = await request(app)
      .patch(`${base}/${uom.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'INACTIVE' })
    expect(res.status).toBe(200)
    expect(res.body.data.status).toBe('INACTIVE')
  })

  it('returns 400 for a lowercase status', async () => {
    const uom = await prisma.uom.create({
      data: { shortName: 'PCS', name: 'Pieces', status: 'ACTIVE', gstUqcId, createdById: 1 },
    })
    const res = await request(app)
      .patch(`${base}/${uom.id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'active' })
    expect(res.status).toBe(400)
  })

  it('returns 400 for an invalid id', async () => {
    const res = await request(app)
      .patch(`${base}/abc/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ACTIVE' })
    expect(res.status).toBe(400)
  })

  it('returns 404 when the UOM does not exist', async () => {
    const res = await request(app)
      .patch(`${base}/999999/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ACTIVE' })
    expect(res.status).toBe(404)
  })
})