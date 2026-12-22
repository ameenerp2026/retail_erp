/**
 * Frontend settings.
 *
 * VITE_USE_MOCKS=true  → development only: shows the design previews of screens
 *                        that have no backend yet, filled with sample data
 * VITE_API_BASE_URL    → axios base URL (default http://localhost:5000)
 */
function readFlag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback
  return value === 'true' || value === '1'
}

export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:5000',
  useMocks: import.meta.env.DEV && readFlag(import.meta.env.VITE_USE_MOCKS as string | undefined, false),
  mockDelayMs: Number(import.meta.env.VITE_MOCK_DELAY_MS ?? 200),
} as const
