import { supabase } from '@/lib/supabase'
import { checked } from './store'
import type { Address, CartLine, Order, Profile } from '@/types/store'

export const isAdmin = async () => Boolean(checked(await supabase.rpc('is_admin')))
export const getProfile = async (id: string) => checked(await supabase.from('profiles').select('*').eq('id', id).single()) as Profile
export const updateProfile = async (id: string, full_name: string, phone: string) =>
  checked(await supabase.from('profiles').update({ full_name, phone }).eq('id', id))
export const getAddresses = async () => checked(await supabase.from('addresses').select('*').order('created_at')) as Address[]
export const addAddress = async (data: Omit<Address, 'id' | 'user_id'>) => checked(await supabase.from('addresses').insert(data))
export const removeAddress = async (id: string) => checked(await supabase.from('addresses').delete().eq('id', id))

const orderFields = '*,order_items(*),order_status_history(*)'
export const getOrders = async (user?: string) => {
  let q = supabase.from('orders').select(orderFields).order('created_at', { ascending: false }).limit(100)
  if (user) q = q.eq('user_id', user)
  return checked(await q) as Order[]
}
export const getOrder = async (id: string, user?: string) => {
  let q = supabase.from('orders').select(orderFields).eq('id', id)
  if (user) q = q.eq('user_id', user)
  return checked(await q.maybeSingle()) as Order | null
}
export const getCart = async (user: string) =>
  checked(await supabase.from('cart_items').select('variant_id,quantity,saved').eq('user_id', user)) as CartLine[]
export const writeCartLine = async (user: string, line: CartLine) => {
  if (!line.quantity) return checked(await supabase.from('cart_items').delete().eq('user_id', user).eq('variant_id', line.variant_id))
  return checked(await supabase.from('cart_items').upsert({ ...line, user_id: user }))
}
export const getWishlist = async (user: string) =>
  (checked(await supabase.from('wishlist_items').select('product_id').eq('user_id', user)) ?? []).map(r => r.product_id as string)
export const writeWish = async (user: string, id: string, enabled: boolean) => enabled
  ? checked(await supabase.from('wishlist_items').upsert({ user_id: user, product_id: id }))
  : checked(await supabase.from('wishlist_items').delete().eq('user_id', user).eq('product_id', id))
