import { Loader2 } from 'lucide-react'

export default function PageLoader() {
  return (
    <div role="status" className="flex min-h-[240px] items-center justify-center gap-2 text-sm text-slate-500">
      <Loader2 size={18} className="animate-spin" />
      Loading...
    </div>
  )
}
