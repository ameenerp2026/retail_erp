import type { LucideIcon } from 'lucide-react'
import {
  Package,
  GitFork,
  Star,
  Sliders,
  Scale,
  Receipt,
  ScanBarcode,
  SlidersHorizontal,
  Activity,
  Boxes,
} from 'lucide-react'

export interface ProductSetupTabItem {
  key: string
  label: string
  icon: LucideIcon
  /** No backend yet */
  comingSoon?: true
}

/** The in-page tabs of Product Setup, matching the Figma design order. */
export const PRODUCT_SETUP_TABS: ProductSetupTabItem[] = [
  { key: 'products', label: 'Products', icon: Package, comingSoon: true },
  { key: 'hierarchy', label: 'Hierarchy', icon: GitFork },
  { key: 'brands', label: 'Brands', icon: Star, comingSoon: true },
  { key: 'attributes', label: 'Attributes', icon: Sliders },
  { key: 'uom', label: 'UOM', icon: Scale },
  { key: 'tax', label: 'Tax', icon: Receipt },
  { key: 'barcode', label: 'Barcode', icon: ScanBarcode, comingSoon: true },
  { key: 'inv-config', label: 'Inv. Config', icon: SlidersHorizontal, comingSoon: true },
  { key: 'activity', label: 'Activity', icon: Activity, comingSoon: true },
  { key: 'kitting', label: 'Kitting & Bundles', icon: Boxes, comingSoon: true },
]
