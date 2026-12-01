import type {
  OpeningStockDoc,
  OpeningStockLine,
  GrnDoc,
  GrnLine,
  AdjustmentDoc,
  AdjustmentLine,
  TransferDoc,
  TransferLine,
  MovementDoc,
  MovementLine,
  StockCountDoc,
  StockCountLine,
  ReturnReceiptDoc,
  ActivityEntry,
} from '@/types/inventoryOperations'

/* ---------------- Opening Stock ---------------- */

export const MOCK_OPENING_STOCK: OpeningStockDoc[] = [
  { id: 'os-1', docNo: 'OS-2611-0001', warehouse: 'Mumbai Central', entryDate: '01-04-2026', lines: 4, products: 4, qty: 240, value: 1860000, createdBy: 'Arjun Sharma', status: 'Posted' },
  { id: 'os-2', docNo: 'OS-2611-0002', warehouse: 'Delhi North', entryDate: '01-04-2026', lines: 12, products: 12, qty: 1180, value: 4680000, createdBy: 'Priya Nair', status: 'Posted' },
  { id: 'os-3', docNo: 'OS-2611-0003', warehouse: 'Bengaluru Main', entryDate: '02-04-2026', lines: 8, products: 7, qty: 960, value: 2940000, createdBy: 'Sai Varma', status: 'Pending Approval' },
  { id: 'os-4', docNo: 'OS-2611-0004', warehouse: 'Pune West', entryDate: '02-04-2026', lines: 6, products: 6, qty: 480, value: 1312500, createdBy: 'Sunita Verma', status: 'Posted' },
  { id: 'os-5', docNo: 'OS-2611-0005', warehouse: 'Hyderabad East', entryDate: '03-04-2026', lines: 3, products: 3, qty: 96, value: 384000, createdBy: 'Kiran Rao', status: 'Draft' },
  { id: 'os-6', docNo: 'OS-2611-0006', warehouse: 'Chennai South', entryDate: '03-04-2026', lines: 2, products: 2, qty: 40, value: 98000, createdBy: 'Meena K', status: 'Draft' },
]

export const MOCK_OPENING_STOCK_LINES: OpeningStockLine[] = [
  { key: '1', product: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', bin: 'A1-R02-B05', batch: 'Not tracked', expiry: '—', qty: 200, uom: 'PCS', unitCost: 28500 },
  { key: '2', product: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', bin: 'A1-R03-B02', batch: 'AT2609', expiry: '15-03-2027', qty: 180, uom: 'BTL', unitCost: 185 },
  { key: '3', product: 'Surf Excel 1kg', sku: 'FMCG-HUL-SRF1KG', bin: 'A2-R01-B04', batch: 'AT2609', expiry: '15-03-2027', qty: 120, uom: 'PCS', unitCost: 245 },
  { key: '4', product: 'Nike Air Max 270', sku: 'APP-NIK-AM270', bin: 'A2-R02-B03', batch: 'Not tracked', expiry: '—', qty: 40, uom: 'PCS', unitCost: 4200 },
]

/* ---------------- GRN ---------------- */

export const MOCK_GRNS: GrnDoc[] = [
  { id: 'grn-1', grnNo: 'GRN-2501248', poNo: 'PO-2501089', vendor: 'Samsung India Pvt Ltd', vendorCode: 'VND-0042', warehouse: 'Mumbai Central', grnDate: '15 Jan 2025', invoiceDc: 'INV-SAM-1842', lines: 5, products: 4, receivedQty: 48, rejectedQty: 2, fullAmount: 14300, acceptedValue: 13200, status: 'Posted' },
  { id: 'grn-2', grnNo: 'GRN-2501247', poNo: 'PO-2501085', vendor: 'HUL India Ltd', vendorCode: 'VND-0031', warehouse: 'Delhi North', grnDate: '15 Jan 2025', invoiceDc: 'DC-HUL-7812', lines: 12, products: 10, receivedQty: 475, rejectedQty: 5, fullAmount: 340000, acceptedValue: 336500, status: 'Posted' },
  { id: 'grn-3', grnNo: 'GRN-2501246', poNo: 'PO-2501081', vendor: 'Nike India Brand Ltd', vendorCode: 'VND-0025', warehouse: 'Bengaluru Main', grnDate: '14 Jan 2025', invoiceDc: 'INV-NKE-9031', lines: 8, products: 6, receivedQty: 96, rejectedQty: 0, fullAmount: 72000, acceptedValue: 72000, status: 'Posted' },
  { id: 'grn-4', grnNo: 'GRN-2501245', poNo: 'PO-2501079', vendor: 'ITC Limited', vendorCode: 'VND-0038', warehouse: 'Hyderabad East', grnDate: '14 Jan 2025', invoiceDc: 'DC-ITC-4401', lines: 15, products: 12, receivedQty: 1180, rejectedQty: 20, fullAmount: 290000, acceptedValue: 286000, status: 'Pending Approval' },
  { id: 'grn-5', grnNo: 'GRN-2501244', poNo: 'PO-2501075', vendor: 'Bosch Power Tools', vendorCode: 'VND-0016', warehouse: 'Pune West', grnDate: '13 Jan 2025', invoiceDc: 'INV-BSH-2288', lines: 4, products: 4, receivedQty: 60, rejectedQty: 0, fullAmount: 288000, acceptedValue: 288000, status: 'Draft' },
  { id: 'grn-6', grnNo: 'GRN-2501243', poNo: 'PO-2501071', vendor: 'Levis Strauss India', vendorCode: 'VND-0022', warehouse: 'Chennai South', grnDate: '13 Jan 2025', invoiceDc: 'DC-LEV-6612', lines: 9, products: 7, receivedQty: 312, rejectedQty: 12, fullAmount: 592800, acceptedValue: 570000, status: 'Draft' },
  { id: 'grn-7', grnNo: 'GRN-2501242', poNo: 'PO-2501068', vendor: 'Cipla Distribution', vendorCode: 'VND-0009', warehouse: 'Nagpur Hub', grnDate: '12 Jan 2025', invoiceDc: 'INV-CIP-9921', lines: 6, products: 6, receivedQty: 144, rejectedQty: 144, fullAmount: 43200, acceptedValue: 0, status: 'Rejected' },
  { id: 'grn-8', grnNo: 'GRN-2501241', poNo: 'PO-2501064', vendor: 'Syska LED Ltd', vendorCode: 'VND-0047', warehouse: 'Bhiwandi Depot', grnDate: '12 Jan 2025', invoiceDc: 'DC-SYS-3309', lines: 3, products: 3, receivedQty: 240, rejectedQty: 0, fullAmount: 84000, acceptedValue: 84000, status: 'Posted' },
]

export const MOCK_GRN_LINES: GrnLine[] = [
  { key: '1', product: 'Samsung Galaxy A15', sku: 'SKU-SAM-A15', serial: true, uom: 'PCS', poQty: 20, pending: 20, receivedQty: 10, rejectedQty: 0, rejectReason: '', unitCost: 12500, batchNo: '', expiry: '' },
  { key: '2', product: 'Samsung 25W Charger', sku: 'SKU-SAM-C25', serial: false, uom: 'PCS', poQty: 50, pending: 50, receivedQty: 20, rejectedQty: 0, rejectReason: 'Damaged', unitCost: 1000, batchNo: '', expiry: '' },
  { key: '3', product: 'Samsung Battery Pack', sku: 'SKU-SAM-BP', serial: false, uom: 'PCS', poQty: 50, pending: 50, receivedQty: 12, rejectedQty: 0, rejectReason: '', unitCost: 2000, batchNo: 'BAT-2501', expiry: '30 Dec 2026' },
]

/* ---------------- Stock Adjustment ---------------- */

export const MOCK_ADJUSTMENTS: AdjustmentDoc[] = [
  { id: 'adj-1', docNo: 'ADJ-2611-0004', warehouse: 'Mumbai Central', date: '04-11-2026', lines: 4, products: 4, qtyIn: 5, qtyOut: 28, netValue: -23995, reason: 'Multiple', status: 'Draft', createdBy: 'Arjun Sharma', postedOn: '—' },
  { id: 'adj-2', docNo: 'ADJ-2611-0003', warehouse: 'Hyderabad East', date: '03-11-2026', lines: 12, products: 12, qtyIn: 0, qtyOut: 120, netValue: -11400, reason: 'Expired', status: 'Pending Approval', createdBy: 'Sai Varma', postedOn: '—' },
  { id: 'adj-3', docNo: 'ADJ-2611-0002', warehouse: 'Delhi North', date: '02-11-2026', lines: 1, products: 1, qtyIn: 24, qtyOut: 0, netValue: 3240, reason: 'Found', status: 'Pending Approval', createdBy: 'Sunita Verma', postedOn: '—' },
  { id: 'adj-4', docNo: 'ADJ-2611-0001', warehouse: 'Bengaluru Main', date: '01-11-2026', lines: 3, products: 3, qtyIn: 0, qtyOut: 3, netValue: -24000, reason: 'Damaged', status: 'Posted', createdBy: 'Kiran Rao', postedOn: '01-11-2026' },
  { id: 'adj-5', docNo: 'ADJ-2610-0098', warehouse: 'Chennai South', date: '31-10-2026', lines: 2, products: 2, qtyIn: 0, qtyOut: 6, netValue: -2180, reason: 'Damaged', status: 'Rejected', createdBy: 'Meena K', postedOn: '—' },
]

export const MOCK_ADJUSTMENT_LINES: AdjustmentLine[] = [
  { key: '1', product: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', bin: 'A-01', batch: 'AT2609', expiry: '15-03-2027', currentQty: 180, direction: 'Decrease', qty: 5, uom: 'BTL', reason: 'Damaged', unitCost: 120 },
  { key: '2', product: 'Dell Latitude 5440', sku: 'IT-DEL-L5440', bin: 'B-12', batch: 'AT2609', expiry: '15-03-2027', currentQty: 12, direction: 'Increase', qty: 2, uom: 'PCS', reason: 'Found', unitCost: 68000 },
  { key: '3', product: '', sku: '', bin: '', batch: '', expiry: '', currentQty: 0, direction: 'Decrease', qty: 0, uom: '', reason: '', unitCost: 0 },
]

/* ---------------- Stock Transfer ---------------- */

export const MOCK_TRANSFERS: TransferDoc[] = [
  { id: 'trf-1', transferNo: 'TRF-2611', from: 'Mumbai Central', to: 'Pune West', created: '31-10-2026', dispatched: '—', received: '—', lines: 5, products: 4, qty: 290, value: 288200, ewayBill: 'On dispatch', status: 'Draft' },
  { id: 'trf-2', transferNo: 'TRF-2610', from: 'Bhiwandi Depot', to: 'Mumbai Central', created: '30-10-2026', dispatched: '30-10-2026', received: '—', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'In transit' },
  { id: 'trf-3', transferNo: 'TRF-2609', from: 'Bhiwandi Depot', to: 'Mumbai Central', created: '30-10-2026', dispatched: '30-10-2026', received: '—', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'In transit' },
  { id: 'trf-4', transferNo: 'TRF-2608', from: 'Pune West', to: 'Pune West', created: '27-10-2026', dispatched: '27-10-2026', received: '28-10-2026', lines: 6, products: 5, qty: 480, value: 196200, ewayBill: '3810 2239 5521', status: 'pending' },
  { id: 'trf-5', transferNo: 'TRF-2607', from: 'Bhiwandi Depot', to: 'Mumbai Central', created: '30-10-2026', dispatched: '30-10-2026', received: '—', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'In transit' },
  { id: 'trf-6', transferNo: 'TRF-2606', from: 'Bhiwandi Depot', to: 'Mumbai Central', created: '30-10-2026', dispatched: '30-10-2026', received: '—', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'In transit' },
  { id: 'trf-7', transferNo: 'TRF-2605', from: 'Nagpur Hub', to: 'Nagpur Hub', created: '24-10-2026', dispatched: '—', received: '—', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
  { id: 'trf-8', transferNo: 'TRF-2604', from: 'Nagpur Hub', to: 'Nagpur Hub', created: '24-10-2026', dispatched: '—', received: '—', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
]

export const MOCK_TRANSFER_LINES: TransferLine[] = [
  { key: '1', product: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', sourceBin: 'A1-R02-B05', batch: 'Not tracked', expiry: '—', available: 200, qty: 5, uom: 'Pcs', unitCost: 28500 },
  { key: '2', product: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', sourceBin: 'A1-R03-B02', batch: 'AT2609', expiry: '15-03-2027', available: 200, qty: 5, uom: 'Pcs', unitCost: 185 },
  { key: '3', product: 'Dove Body Wash 500ml', sku: 'FMCG-DOV-BW500', sourceBin: 'A1-R03-B02', batch: 'AT2609', expiry: '15-03-2027', available: 200, qty: 5, uom: 'Pcs', unitCost: 185 },
  { key: '4', product: 'ITC Aashirvaad Atta 5kg', sku: 'FMCG-ITC-AASH500', sourceBin: 'A1-R03-B02', batch: 'AT2609', expiry: '15-03-2027', available: 200, qty: 5, uom: 'Pcs', unitCost: 185 },
]

/* ---------------- Stock Receivables ---------------- */

export const MOCK_RECEIVABLES: MovementDoc[] = [
  { id: 'srd-1', docNo: 'SRD-2611', from: 'Mumbai Central', to: 'Pune West', arrived: '31-10-2026', received: '28-10-2026', lines: 5, products: 4, qty: 290, value: 288200, ewayBill: 'On dispatch', status: 'Received' },
  { id: 'srd-2', docNo: 'SRD-2610', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'srd-3', docNo: 'SRD-2609', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'srd-4', docNo: 'SRD-2608', from: 'Pune West', to: 'Pune West', arrived: '27-10-2026', received: '—', lines: 6, products: 5, qty: 480, value: 196200, ewayBill: '3810 2239 5521', status: 'pending' },
  { id: 'srd-5', docNo: 'SRD-2607', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'srd-6', docNo: 'SRD-2606', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'srd-7', docNo: 'SRD-2605', from: 'Nagpur Hub', to: 'Nagpur Hub', arrived: '24-10-2026', received: '28-10-2026', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
  { id: 'srd-8', docNo: 'SRD-2604', from: 'Nagpur Hub', to: 'Nagpur Hub', arrived: '24-10-2026', received: '28-10-2026', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
]

export const MOCK_RECEIVABLE_LINES: MovementLine[] = [
  { key: '1', product: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', batch: 'Not tracked', expiry: '—', dispatched: 200, received: 190, short: 5, damaged: 5, unitCost: 28500, value: 228000, suggestedBin: 'A1-R02-B05' },
  { key: '2', product: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', batch: 'AT2609', expiry: '15-03-2027', dispatched: 200, received: 190, short: 5, damaged: 5, unitCost: 28500, value: 228000, suggestedBin: 'A1-R02-B05' },
  { key: '3', product: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', batch: 'AT2609', expiry: '15-03-2027', dispatched: 200, received: 190, short: 5, damaged: 5, unitCost: 28500, value: 228000, suggestedBin: 'A1-R02-B05' },
  { key: '4', product: 'Samsung Galaxy A54 5G', sku: 'ELE-SAM-A54', batch: 'AT2609', expiry: '15-03-2027', dispatched: 200, received: 5, short: 5, damaged: 5, unitCost: 28500, value: 228000, suggestedBin: 'A1-R02-B05' },
]

/* ---------------- Stock Returns ---------------- */

export const MOCK_RETURNS_IN: MovementDoc[] = MOCK_RECEIVABLES.map((doc) => ({
  ...doc,
  id: doc.id.replace('srd', 'rdn'),
  docNo: doc.docNo.replace('SRD', 'RDN'),
}))

export const MOCK_RETURNS_OUT: MovementDoc[] = [
  { id: 'rdx-1', docNo: 'RDN-2611', from: 'Mumbai Central', to: 'Pune West', arrived: '31-10-2026', received: '—', lines: 5, products: 4, qty: 290, value: 288200, ewayBill: 'On dispatch', status: 'pending' },
  { id: 'rdx-2', docNo: 'RDN-2610', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'rdx-3', docNo: 'RDN-2609', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'rdx-4', docNo: 'RDN-2608', from: 'Pune West', to: 'Pune West', arrived: '27-10-2026', received: '—', lines: 6, products: 5, qty: 480, value: 196200, ewayBill: '3810 2239 5521', status: 'pending' },
  { id: 'rdx-5', docNo: 'RDN-2607', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'rdx-6', docNo: 'RDN-2606', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'rdx-7', docNo: 'RDN-2605', from: 'Nagpur Hub', to: 'Nagpur Hub', arrived: '24-10-2026', received: '—', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
  { id: 'rdx-8', docNo: 'RDN-2604', from: 'Nagpur Hub', to: 'Nagpur Hub', arrived: '24-10-2026', received: '—', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
]

/* ---------------- Stock Count ---------------- */

export const MOCK_STOCK_COUNTS: StockCountDoc[] = [
  { id: 'cnt-1', countNo: 'CNT-2611', warehouse: 'Mumbai Central', warehouseCode: 'WH-IN-MUM-01', scope: 'Bins: Aisle A1-A4', countDate: '04-11-2026', counted: '140 / 140', varianceQty: 0, value: 0, accuracy: 0, status: 'Counting', approvedBy: '—' },
  { id: 'cnt-2', countNo: 'CNT-2610', warehouse: 'Delhi North', warehouseCode: 'WH-IN-DEL-02', scope: 'Category: FMCG', countDate: '03-11-2026', counted: '140 / 140', varianceQty: -14, value: -3056, accuracy: 95.7, status: 'Pending Approval', approvedBy: '—' },
  { id: 'cnt-3', countNo: 'CNT-2609', warehouse: 'Bengaluru Main', warehouseCode: 'WH-IN-BLR-01', scope: 'Full warehouse', countDate: '01-11-2026', counted: '312 / 312', varianceQty: -9, value: -31250, accuracy: 98.1, status: 'Posted', approvedBy: 'Arun Nair' },
  { id: 'cnt-4', countNo: 'CNT-2608', warehouse: 'Pune West', warehouseCode: 'WH-IN-PUN-03', scope: 'products (24)', countDate: '30-10-2026', counted: '—', varianceQty: 0, value: 0, accuracy: 0, status: 'Cancelled', approvedBy: '—' },
]

export const MOCK_STOCK_COUNT_LINES: StockCountLine[] = [
  { key: '1', bin: 'A2-R01-B04', product: 'Surf Excel 1kg', sku: 'FMCG-HUL-SRF1KG', batch: 'AT2609', expiry: '15-03-2027', uom: 'PCS', countedQty: null, addedDuringCount: false },
  { key: '2', bin: 'A2-R02-B01', product: 'Syska Fan 48"', sku: 'HRD-SYL-FAN48', batch: 'Not tracked', expiry: '—', uom: 'PCS', countedQty: null, addedDuringCount: false },
  { key: '3', bin: 'A3-R01-B02', product: 'Voltaren Gel 50g', sku: 'PHR-VOL-P500', batch: 'AT2609', expiry: '15-03-2027', uom: 'PCS', countedQty: null, addedDuringCount: false },
  { key: '4', bin: 'A4-R05-B01', product: 'ITC Aashirvaad Atta 5kg', sku: 'FMCG-ITC-AASH500', batch: 'AT2609', expiry: '15-03-2027', uom: 'PCS', countedQty: null, addedDuringCount: false },
  { key: '5', bin: 'A2-R02-B03', product: 'Nike Air Max 270', sku: 'APP-NIK-AM270', batch: 'Not tracked', expiry: '—', uom: 'PCS', countedQty: 6, addedDuringCount: true },
]

/* ---------------- Return Receipt ---------------- */

export const MOCK_RETURN_RECEIPTS: ReturnReceiptDoc[] = [
  { id: 'rnd-1', docNo: 'RND-2611', from: 'Mumbai Central', to: 'Pune West', arrived: '31-10-2026', received: '28-10-2026', lines: 5, products: 4, qty: 290, value: 288200, ewayBill: 'On dispatch', status: 'Received' },
  { id: 'rnd-2', docNo: 'RND-2610', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '—', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'pending' },
  { id: 'rnd-3', docNo: 'RND-2609', from: 'Bhiwandi Depot', to: 'Mumbai Central', arrived: '30-10-2026', received: '28-10-2026', lines: 8, products: 8, qty: 1200, value: 430500, ewayBill: '3810 2244 7712', status: 'Received' },
  { id: 'rnd-4', docNo: 'RND-2608', from: 'Pune West', to: 'Pune West', arrived: '27-10-2026', received: '—', lines: 6, products: 5, qty: 480, value: 196200, ewayBill: '3810 2239 5521', status: 'pending' },
  { id: 'rnd-5', docNo: 'RND-2607', from: 'Nagpur Hub', to: 'Nagpur Hub', arrived: '24-10-2026', received: '—', lines: 2, products: 2, qty: 40, value: 9800, ewayBill: '—', status: 'Cancelled' },
]

/* ---------------- Activity ---------------- */

export const MOCK_OPERATIONS_ACTIVITY: ActivityEntry[] = [
  { id: 'act-1', event: 'Approved & posted', tone: 'approved', document: 'GRN/MUM/26-27/0233', documentType: 'GRN', warehouse: 'Mumbai Central', warehouseCode: 'MUM-CNTRL', summary: 'PO/26-27/0411 · 800 units ·', amount: '₹1,96,400', actor: 'Arjun Sharma', actorRole: 'Self-approved', actorInitials: 'AS', actorTone: 'blue', date: '17-11-2026', time: '11:42' },
  { id: 'act-2', event: 'Received with shortage', tone: 'shortage', document: 'RR/MUM/26-27/0604', documentType: 'Return Receipt', warehouse: 'Mumbai Central', warehouseCode: 'MUM-CNTRL', summary: '8 units short · Discrepancy flagged', amount: '₹635', actor: 'Ameen', actorRole: 'Inbound Lead', actorInitials: 'AM', actorTone: 'amber', date: '17-11-2026', time: '11:42' },
  { id: 'act-3', event: 'Count started', tone: 'progress', document: 'CNT/MUM/26-27/0019', documentType: 'Stock Count', warehouse: 'Mumbai Central', warehouseCode: 'MUM-CNTRL', summary: 'Aisle A1 to A4 · 32 bins · 1,450 units counted', amount: '', actor: 'Arjun Sharma', actorRole: 'Inventory Mgr', actorInitials: 'AS', actorTone: 'blue', date: '17-11-2026', time: '11:42' },
  { id: 'act-4', event: 'Submitted for approval', tone: 'progress', document: 'TRF/MUM/26-27/0088', documentType: 'Stock Transfer', warehouse: 'Bengaluru Hub', warehouseCode: 'BLR-HUB', summary: '6 lines · 1,200 units transferred to BLR-02', amount: '', actor: 'Ravi S', actorRole: 'Logistics Supv', actorInitials: 'RS', actorTone: 'green', date: '17-11-2026', time: '11:42' },
  { id: 'act-5', event: 'Saved as draft', tone: 'draft', document: 'CNT/BLR/26-27/0034', documentType: 'Stock Count', warehouse: 'Bengaluru Hub', warehouseCode: 'BLR-HUB', summary: 'Zone B racking count · 14 of 48 bins entered', amount: '', actor: 'Kiran M', actorRole: 'Inventory Auditor', actorInitials: 'KM', actorTone: 'orange', date: '17-11-2026', time: '11:42' },
  { id: 'act-6', event: 'Approved & posted', tone: 'approved', document: 'GRN/BLR/26-27/0189', documentType: 'GRN', warehouse: 'Bengaluru Hub', warehouseCode: 'BLR-HUB', summary: 'Vendor invoice INV-9041 · 450 units verified', amount: '', actor: 'Arjun Sharma', actorRole: 'Self-approved', actorInitials: 'AS', actorTone: 'blue', date: '17-11-2026', time: '11:42' },
  { id: 'act-7', event: 'Approved & posted', tone: 'approved', document: 'GRN/BLR/26-27/0189', documentType: 'GRN', warehouse: 'Bengaluru Hub', warehouseCode: 'BLR-HUB', summary: 'Vendor invoice INV-9041 · 450 units verified', amount: '', actor: 'Arjun Sharma', actorRole: 'Self-approved', actorInitials: 'AS', actorTone: 'blue', date: '17-11-2026', time: '11:42' },
  { id: 'act-8', event: 'Approved & posted', tone: 'approved', document: 'GRN/BLR/26-27/0189', documentType: 'GRN', warehouse: 'Bengaluru Hub', warehouseCode: 'BLR-HUB', summary: 'Vendor invoice INV-9041 · 450 units verified', amount: '', actor: 'Arjun Sharma', actorRole: 'Self-approved', actorInitials: 'AS', actorTone: 'blue', date: '17-11-2026', time: '11:42' },
]
