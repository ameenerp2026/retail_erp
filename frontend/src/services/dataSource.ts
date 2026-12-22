import { env } from '@/config/env'

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * For screens that have no backend yet: sample data in preview mode
 * (VITE_USE_MOCKS=true, development only), the API otherwise.
 *
 * A failed API call is never replaced with sample data. Services with a
 * working API call it directly instead of using this.
 */
export async function fromMockOrApi<T>(
  mockData: T | (() => T | Promise<T>),
  apiCall: () => Promise<T>
): Promise<T> {
  const mock = async (): Promise<T> => {
    if (env.mockDelayMs > 0) await delay(env.mockDelayMs)
    return typeof mockData === 'function'
      ? await (mockData as () => T | Promise<T>)()
      : mockData
  }

  return env.useMocks ? mock() : apiCall()
}
