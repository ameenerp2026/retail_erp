import { env } from '@/config/env'

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

type MockData<T> = T | (() => T | Promise<T>)

async function readMock<T>(mockData: MockData<T>): Promise<T> {
  if (env.mockDelayMs > 0) await delay(env.mockDelayMs)
  return typeof mockData === 'function'
    ? await (mockData as () => T | Promise<T>)()
    : mockData
}

/**
 * For screens that have no backend yet: sample data in preview mode
 * (VITE_USE_MOCKS=true, development only), the API otherwise.
 *
 * A failed API call is never replaced with sample data. Services with a
 * working API call it directly instead of using this.
 */
export async function fromMockOrApi<T>(
  mockData: MockData<T>,
  apiCall: () => Promise<T>
): Promise<T> {
  return env.useMocks ? readMock(mockData) : apiCall()
}

/**
 * For screens that are shown with sample data until their API exists, also in
 * production. When the API is ready, use `plannedApiCall` directly instead.
 */
export async function fromSampleData<T>(
  mockData: MockData<T>,
  // Not called yet: records which endpoint the screen will use
  plannedApiCall: () => Promise<T>
): Promise<T> {
  void plannedApiCall
  return readMock(mockData)
}
