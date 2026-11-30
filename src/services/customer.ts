import { supabase } from '@/lib/supabase'
import { storeRequest } from './store'
import type { Order } from '@/types/store'

export const isAdmin = async () => Boolean(await storeRequest(() => supabase.rpc('is_admin')))

const orderFields = '*,order_items(*),order_status_history(*)'
export const getOrder = async (id: string) =>
  await storeRequest(() => supabase.from('orders').select(orderFields).eq('id', id).maybeSingle()) as Order | null
