import type { ReactNode } from 'react'
import { env } from '@/config/env'
import ModulePlaceholder from '@/modules/Inventory/pages/ModulePlaceholder'

type Props = {
  title: string
  description?: string
  /** Show the screen to everyone, not only in development */
  showSampleData?: boolean
  /** The design preview, which shows sample data */
  children: ReactNode
}

/**
 * For screens that have no backend yet. Users see "coming soon"; developers can
 * see the design with VITE_USE_MOCKS=true.
 */
export default function PreviewScreen({ title, description, showSampleData = false, children }: Props) {
  if (!env.useMocks && !showSampleData) {
    return <ModulePlaceholder title={title} description={description} />
  }

  return (
    <>
      <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
        Sample data. Changes on this screen are not saved yet.
      </p>
      {children}
    </>
  )
}
