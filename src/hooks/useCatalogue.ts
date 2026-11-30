import { useQuery } from '@tanstack/react-query'
import { getCatalogue, getSettings, type Filters } from '@/services/store'

export const useCatalogue = (filters: Filters, enabled = true) =>
  useQuery({ queryKey: ['catalogue', filters], queryFn: () => getCatalogue(filters), enabled })
export const useSettings = () => useQuery({ queryKey: ['site-settings'], queryFn: getSettings, staleTime: 300_000 })
