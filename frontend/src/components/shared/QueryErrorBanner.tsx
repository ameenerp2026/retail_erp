import { useCallback, useSyncExternalStore } from 'react'
import { useQueryClient, type Query } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { getApiErrorMessage } from '@/utils/apiError'

const hasFailed = (query: Query) => query.state.status === 'error' && query.isActive()

/** Shown above any page whose data did not load, so that an empty list is never misleading. */
export default function QueryErrorBanner() {
  const queryClient = useQueryClient()
  const cache = queryClient.getQueryCache()
  const subscribe = useCallback((onChange: () => void) => cache.subscribe(onChange), [cache])
  const message = useSyncExternalStore(subscribe, () => {
    const failed = cache.getAll().find(hasFailed)
    return failed
      ? getApiErrorMessage(failed.state.error, 'The server could not be reached.')
      : null
  })

  if (message === null) return null

  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      <AlertTriangle size={16} className="shrink-0" />
      <span className="flex-1">Some information on this page could not be loaded. {message}</span>
      <button
        type="button"
        onClick={() => void queryClient.refetchQueries({ predicate: hasFailed })}
        className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-semibold hover:bg-red-100"
      >
        Try again
      </button>
    </div>
  )
}
