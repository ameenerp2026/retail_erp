import { useQuery } from '@tanstack/react-query'
import type { ICity } from 'country-state-city'
import Country from 'country-state-city/lib/country'
import State from 'country-state-city/lib/state'

const NO_CITIES: ICity[] = []

export const getCountries = () => Country.getAllCountries()

export const getStates = (countryCode: string) => State.getStatesOfCountry(countryCode)

/** The list of all cities is about 8 MB, so it is downloaded only when needed. */
export const useCities = (countryCode: string, stateCode: string) => {
  const { data = NO_CITIES } = useQuery({
    queryKey: ['cities', countryCode, stateCode],
    queryFn: async () => {
      const { default: City } = await import('country-state-city/lib/city')
      return City.getCitiesOfState(countryCode, stateCode)
    },
    enabled: Boolean(countryCode && stateCode),
    staleTime: Infinity,
  })
  return data
}
