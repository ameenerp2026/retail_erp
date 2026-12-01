import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { INVENTORY_OPERATIONS_TABS } from '@/config/inventoryOperationsTabs'
import OpeningStockTab from '../components/operations/openingStock/OpeningStockTab'
import EntryOpeningStock from '../components/operations/openingStock/EntryOpeningStock'
import GrnTab from '../components/operations/grn/GrnTab'
import ReceiveAgainstPo from '../components/operations/grn/ReceiveAgainstPo'
import AdjustmentsTab from '../components/operations/adjustments/AdjustmentsTab'
import NewAdjustment from '../components/operations/adjustments/NewAdjustment'
import TransfersTab from '../components/operations/transfers/TransfersTab'
import NewTransfer from '../components/operations/transfers/NewTransfer'
import ReceivablesTab from '../components/operations/receivables/ReceivablesTab'
import ReceivableDetail from '../components/operations/receivables/ReceivableDetail'
import ReturnsTab from '../components/operations/returns/ReturnsTab'
import ReturnDetail from '../components/operations/returns/ReturnDetail'
import StockCountTab from '../components/operations/stockCount/StockCountTab'
import StockCountSheet from '../components/operations/stockCount/StockCountSheet'
import ReturnReceiptTab from '../components/operations/returnReceipt/ReturnReceiptTab'
import ReturnReceiptDetail from '../components/operations/returnReceipt/ReturnReceiptDetail'
import ActivityTab from '../components/operations/activity/ActivityTab'

const BASE = '/inventory/inventory-operations'

export default function InventoryOperations() {
  return (
    <div className="page-shell">
      {/* In-page 9-tab toolbar */}
      <div className="flex items-center gap-4 overflow-x-auto border-b border-slate-200 bg-white px-4 sm:gap-6 sm:px-6 hide-scrollbar">
        {INVENTORY_OPERATIONS_TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <NavLink
              key={tab.key}
              to={`${BASE}/${tab.key}`}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 py-3 px-1 text-xs font-medium transition-colors sm:text-[12.5px] ${
                  isActive
                    ? '-mb-px border-[#155DFC] font-semibold text-[#155DFC]'
                    : 'border-transparent text-[#475569] hover:text-[#0F2A66]'
                }`
              }
            >
              <Icon size={14} className="shrink-0" />
              <span>{tab.label}</span>
            </NavLink>
          )
        })}
      </div>

      {/* Tab content */}
      <div className="mt-4">
        <Routes>
          <Route index element={<Navigate to="opening-stock" replace />} />

          <Route path="opening-stock" element={<OpeningStockTab />} />
          <Route path="opening-stock/:id" element={<EntryOpeningStock />} />

          <Route path="grn" element={<GrnTab />} />
          <Route path="grn/:id" element={<ReceiveAgainstPo />} />

          <Route path="stock-adjustment" element={<AdjustmentsTab />} />
          <Route path="stock-adjustment/:id" element={<NewAdjustment />} />

          <Route path="stock-transfer" element={<TransfersTab />} />
          <Route path="stock-transfer/:id" element={<NewTransfer />} />

          <Route path="stock-receivables" element={<ReceivablesTab />} />
          <Route path="stock-receivables/:id" element={<ReceivableDetail />} />

          <Route path="stock-returns" element={<ReturnsTab />} />
          <Route path="stock-returns/:id" element={<ReturnDetail />} />

          <Route path="stock-count" element={<StockCountTab />} />
          <Route path="stock-count/:id" element={<StockCountSheet />} />

          <Route path="return-receipt" element={<ReturnReceiptTab />} />
          <Route path="return-receipt/:id" element={<ReturnReceiptDetail />} />

          <Route path="activity" element={<ActivityTab />} />

          <Route path="*" element={<Navigate to="opening-stock" replace />} />
        </Routes>
      </div>
    </div>
  )
}
