import { useQuery } from '@tanstack/react-query'
import { useStore } from './useStore'
import { getVariants } from '@/services/store'

export function useBag() {
  const store = useStore()
  const ids = store.cart.map(line => line.variant_id).sort()
  const query = useQuery({ queryKey: ['bag-variants',ids], queryFn: () => getVariants(ids), enabled: !!ids.length, staleTime:0 })
  const items = store.cart.map(line => {
    const variant = query.data?.find(item => item.id === line.variant_id)
    return { line, variant, product: variant?.products }
  })
  const active = items.filter(({line}) => !line.saved)
  const subtotal = active.reduce((sum, {line,variant}) => sum + (variant?.price ?? 0) * line.quantity,0)
  const invalid = active.some(({line,variant,product}) => !variant || !product?.published || product.demo || line.quantity > variant.stock)
  return { ...store, query, items, active, subtotal, invalid }
}
