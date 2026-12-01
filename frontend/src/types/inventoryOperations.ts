/** Types for the Inventory Operations module (Opening Stock, GRN, adjustments,
 *  transfers, receivables, returns, counts and receipts). */

export type OpsStatus =
  | 'Draft'
  | 'Posted'
  | 'Pending Approval'
  | 'Rejected'
  | 'In transit'
  | 'pending'
  | 'Received'
  | 'Cancelled'
  | 'Counting'

/* ---------------- Opening Stock ---------------- */

export interface OpeningStockDoc {
  id: string
  docNo: string
  warehouse: string
  entryDate: string
  lines: number
  products: number
  qty: number
  value: number
  createdBy: string
  status: OpsStatus
}

export interface OpeningStockLine {
  key: string
  product: string
  sku: string
  bin: string
  batch: string
  expiry: string
  qty: number
  uom: string
  unitCost: number
}

/* ---------------- GRN ---------------- */

export interface GrnDoc {
  id: string
  grnNo: string
  poNo: string
  vendor: string
  vendorCode: string
  warehouse: string
  grnDate: string
  invoiceDc: string
  lines: number
  products: number
  receivedQty: number
  rejectedQty: number
  fullAmount: number
  acceptedValue: number
  status: OpsStatus
}

export interface GrnLine {
  key: string
  product: string
  sku: string
  serial: boolean
  uom: string
  poQty: number
  pending: number
  receivedQty: number
  rejectedQty: number
  rejectReason: string
  unitCost: number
  batchNo: string
  expiry: string
}

/* ---------------- Stock Adjustment ---------------- */

export interface AdjustmentDoc {
  id: string
  docNo: string
  warehouse: string
  date: string
  lines: number
  products: number
  qtyIn: number
  qtyOut: number
  netValue: number
  reason: string
  status: OpsStatus
  createdBy: string
  postedOn: string
}

export interface AdjustmentLine {
  key: string
  product: string
  sku: string
  bin: string
  batch: string
  expiry: string
  currentQty: number
  direction: 'Increase' | 'Decrease'
  qty: number
  uom: string
  reason: string
  unitCost: number
}

/* ---------------- Stock Transfer ---------------- */

export interface TransferDoc {
  id: string
  transferNo: string
  from: string
  to: string
  created: string
  dispatched: string
  received: string
  lines: number
  products: number
  qty: number
  value: number
  ewayBill: string
  status: OpsStatus
}

export interface TransferLine {
  key: string
  product: string
  sku: string
  sourceBin: string
  batch: string
  expiry: string
  available: number
  qty: number
  uom: string
  unitCost: number
}

/* ---------------- Stock Receivables / Returns ---------------- */

export interface MovementDoc {
  id: string
  docNo: string
  from: string
  to: string
  arrived: string
  received: string
  lines: number
  products: number
  qty: number
  value: number
  ewayBill: string
  status: OpsStatus
}

export interface MovementLine {
  key: string
  product: string
  sku: string
  batch: string
  expiry: string
  dispatched: number
  received: number
  short: number
  damaged: number
  unitCost: number
  value: number
  suggestedBin: string
}

/* ---------------- Stock Count ---------------- */

export interface StockCountDoc {
  id: string
  countNo: string
  warehouse: string
  warehouseCode: string
  scope: string
  countDate: string
  counted: string
  varianceQty: number
  value: number
  accuracy: number
  status: OpsStatus
  approvedBy: string
}

export interface StockCountLine {
  key: string
  bin: string
  product: string
  sku: string
  batch: string
  expiry: string
  uom: string
  countedQty: number | null
  addedDuringCount: boolean
}

/* ---------------- Return Receipt ---------------- */

export interface ReturnReceiptDoc {
  id: string
  docNo: string
  from: string
  to: string
  arrived: string
  received: string
  lines: number
  products: number
  qty: number
  value: number
  ewayBill: string
  status: OpsStatus
}

/* ---------------- Activity ---------------- */

export type ActivityEventTone = 'approved' | 'shortage' | 'progress' | 'draft'

export type ActivityActorTone = 'blue' | 'amber' | 'green' | 'orange'

export interface ActivityEntry {
  id: string
  event: string
  tone: ActivityEventTone
  document: string
  documentType: string
  warehouse: string
  warehouseCode: string
  summary: string
  amount: string
  actor: string
  actorRole: string
  actorInitials: string
  actorTone: ActivityActorTone
  date: string
  time: string
}
