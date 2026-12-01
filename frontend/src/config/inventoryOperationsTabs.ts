import type { LucideIcon } from 'lucide-react'
import {
  PackageOpen,
  ClipboardList,
  SlidersHorizontal,
  ArrowLeftRight,
  RefreshCw,
  Undo2,
  ClipboardCheck,
  PackageCheck,
  Activity,
} from 'lucide-react'

export interface InventoryOperationsTab {
  key: string
  label: string
  icon: LucideIcon
}

/** In-page tabs of Inventory Operations, in the Figma design order. */
export const INVENTORY_OPERATIONS_TABS: InventoryOperationsTab[] = [
  { key: 'opening-stock', label: 'Opening Stock', icon: PackageOpen },
  { key: 'grn', label: 'GRN', icon: ClipboardList },
  { key: 'stock-adjustment', label: 'Stock Adjustment', icon: SlidersHorizontal },
  { key: 'stock-transfer', label: 'Stock Transfer', icon: ArrowLeftRight },
  { key: 'stock-receivables', label: 'Stock Receivables', icon: RefreshCw },
  { key: 'stock-returns', label: 'Stock Returns', icon: Undo2 },
  { key: 'stock-count', label: 'Stock Count', icon: ClipboardCheck },
  { key: 'return-receipt', label: 'Return Receipt', icon: PackageCheck },
  { key: 'activity', label: 'Activity', icon: Activity },
]

export type InventoryOperationsTabKey = (typeof INVENTORY_OPERATIONS_TABS)[number]['key']
