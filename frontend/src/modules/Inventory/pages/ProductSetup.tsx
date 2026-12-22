import { lazy, type ReactNode } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { PRODUCT_SETUP_TABS } from '@/config/productSetupTabs'
import PreviewScreen from '@/components/shared/PreviewScreen'

const HierarchyTab = lazy(() => import('../components/hierarchy/HierarchyTab'))
const AttributesTab = lazy(() => import('../components/attributes/AttributesTab'))
const UomTab = lazy(() => import('../components/uom/UomTab'))
const TaxTab = lazy(() => import('../components/tax/TaxTab'))

// No backend yet: only shown as design previews
const ProductsTab = lazy(() => import('../components/products/ProductsTab'))
const BrandsTab = lazy(() => import('../components/brands/BrandsTab'))
const PricingTab = lazy(() => import('../components/pricing/PricingTab'))
const VendorMappingTab = lazy(() => import('../components/vendors/VendorMappingTab'))
const BarcodeTab = lazy(() => import('../components/barcode/BarcodeTab'))
const InventoryConfigTab = lazy(() => import('../components/config/InventoryConfigTab'))
const ActivityTab = lazy(() => import('../components/activity/ActivityTab'))
const KittingTab = lazy(() => import('../components/kitting/KittingTab'))

const preview = (title: string, screen: ReactNode) => (
  <PreviewScreen title={title}>{screen}</PreviewScreen>
)

export default function ProductSetup() {
  return (
    <div className="page-shell">
      {/* In-page tabs toolbar */}
      <div className="flex items-center gap-5 sm:gap-6 overflow-x-auto border-b border-slate-200 bg-white px-4 sm:px-6 scrollbar-none">
        {PRODUCT_SETUP_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.key}
              to={`/inventory/product-setup/${tab.key}`}
              className={({ isActive }) =>
                `flex items-center gap-2 shrink-0 whitespace-nowrap border-b-2 py-3 px-1 text-xs sm:text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'border-[#155DFC] text-[#155DFC] font-semibold -mb-[1px]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`
              }
            >
              <Icon size={15} className="shrink-0" />
              <span>{tab.label}</span>
              {tab.comingSoon && <span className="text-[10px] text-slate-400">Soon</span>}
            </NavLink>
          );
        })}
      </div>

      {/* Tab content */}
      <div className="mt-4">
        <Routes>
          <Route index element={<Navigate to="hierarchy" replace />} />
          <Route path="products" element={preview('Products', <ProductsTab />)} />
          <Route path="hierarchy" element={<HierarchyTab />} />
          <Route path="brands" element={preview('Brands', <BrandsTab />)} />
          <Route path="attributes" element={<AttributesTab />} />
          <Route path="uom" element={<UomTab />} />
          <Route path="pricing" element={preview('Pricing', <PricingTab />)} />
          <Route path="tax" element={<TaxTab />} />
          <Route path="vendors" element={preview('Vendor Mapping', <VendorMappingTab />)} />
          <Route path="barcode" element={preview('Barcode', <BarcodeTab />)} />
          <Route path="inv-config" element={preview('Inventory Configuration', <InventoryConfigTab />)} />
          <Route path="activity" element={preview('Product Activity', <ActivityTab />)} />
          <Route path="kitting" element={preview('Kitting & Bundles', <KittingTab />)} />
        </Routes>
      </div>
    </div>
  )
}
