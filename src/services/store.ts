import { supabase } from '@/lib/supabase'
import type { Brand, Category, Delivery, FAQ, Order, Product, Promotion, Review, Settings, TimelineEntry } from '@/types/store'

type StoreResponse = { data: unknown; error: { message: string; code?: string } | null }

export class StoreSetupError extends Error {
  constructor() {
    super('The online store is being set up. Please check back shortly.')
    this.name = 'StoreSetupError'
  }
}

export function checked<T extends StoreResponse>(response: T): T['data'] {
  if (response.error?.code === 'PGRST205' || response.error?.code === 'PGRST202') throw new StoreSetupError()
  if (response.error) throw new Error(response.error.message)
  return response.data
}

let settingsRequest: Promise<Settings> | undefined
let schemaReady = false
let setupRetryAt = 0

export async function getSettings() {
  if (settingsRequest) return settingsRequest
  if (Date.now() < setupRetryAt) throw new StoreSetupError()

  settingsRequest = (async () => {
    try {
      const settings = checked(await supabase.from('site_settings').select('*').eq('id', true).maybeSingle()) as Settings | null
      if (!settings) throw new StoreSetupError()
      schemaReady = true
      return settings
    } catch (error) {
      schemaReady = false
      if (error instanceof StoreSetupError) setupRetryAt = Date.now() + 15_000
      throw error
    } finally {
      settingsRequest = undefined
    }
  })()
  return settingsRequest
}

export async function storeRequest<T extends StoreResponse>(execute: () => PromiseLike<T>): Promise<T['data']> {
  if (!schemaReady) await getSettings()
  return checked(await execute())
}

const productFields = '*, categories(*), brands(*), product_variants(*), product_images(*)'
export const getCategories = async () => await storeRequest(() => supabase.from('categories').select('*').order('name')) as Category[]
export const getBrands = async () => await storeRequest(() => supabase.from('brands').select('*').order('name')) as Brand[]
export const getProduct = async (slug: string) =>
  await storeRequest(() => supabase.from('products').select(productFields).eq('slug', slug).eq('published', true).maybeSingle()) as Product | null
export const getProductsById = async (ids: string[]) => ids.length
  ? await storeRequest(() => supabase.from('products').select(productFields).eq('published', true).in('id', ids)) as Product[] : []
export const getVariants = async (ids: string[]) => ids.length
  ? await storeRequest(() => supabase.from('product_variants').select('*,products(id,name,slug,cover_url,demo,published)').in('id', ids).eq('active', true)) as (import('@/types/store').Variant & { products: Pick<Product, 'id' | 'name' | 'slug' | 'cover_url' | 'demo' | 'published'> | null })[] : []

export type Filters = { category?: string; brand?: string; condition?: string; q?: string; min?: string; max?: string; storage?: string; ram?: string; colour?: string; availability?: string; sort?: string; section?: string; page?: number; limit?: number }

function priceFilter(value?: string) {
  const amount = Number(value)
  return value && Number.isFinite(amount) && amount >= 0 && amount <= 21474836.47 ? Math.round(amount * 100) : null
}

export async function getCatalogue(f: Filters = {}) {
  const { ids, total } = await storeRequest(() => supabase.rpc('catalogue', {
    p_category: f.category ?? '', p_brand: f.brand ?? '', p_condition: f.condition ?? '', p_search: f.q?.trim() ?? '',
    p_min: priceFilter(f.min), p_max: priceFilter(f.max), p_storage: f.storage?.trim() ?? '', p_ram: f.ram?.trim() ?? '',
    p_color: f.colour?.trim() ?? '', p_availability: f.availability ?? '', p_sort: f.sort ?? 'featured',
    p_section: f.section ?? '', p_page: f.page ?? 0, p_limit: f.limit ?? 12,
  })) as { ids: string[]; total: number }
  const products = await getProductsById(ids)
  const map = new Map(products.map(p => [p.id, p]))
  return { items: ids.flatMap(id => map.has(id) ? [map.get(id)!] : []), total }
}

export const getPromotions = async () => {
  const now = new Date().toISOString()
  return await storeRequest(() => supabase.from('promotions').select('*').eq('active', true)
    .or('starts_at.is.null,starts_at.lte.' + now).or('ends_at.is.null,ends_at.gt.' + now).order('created_at', { ascending: false })) as Promotion[]
}
export const getFAQs = async () => await storeRequest(() => supabase.from('faqs').select('*').eq('active', true).order('position')) as FAQ[]
export const getDeliveryZones = async () => await storeRequest(() => supabase.from('delivery_zones').select('*').eq('active', true).order('state')) as Delivery[]
export const getReviews = async (product?: string) => {
  let query = supabase.from('reviews').select('id,product_id,display_name,rating,body,approved,created_at').eq('approved', true).order('created_at', { ascending: false }).limit(12)
  if (product) query = query.eq('product_id', product)
  return await storeRequest(() => query) as Review[]
}
export const subscribe = async (email: string) => storeRequest(() => supabase.rpc('subscribe', { p_email: email.trim() }))
export const sendContact = async (name: string, email: string, message: string) =>
  storeRequest(() => supabase.rpc('contact_store', { p_name: name, p_email: email.trim(), p_message: message }))
export const quoteDelivery = async (state: string, city: string) =>
  await storeRequest(() => supabase.rpc('delivery_quote', { p_state: state, p_city: city })) as { fee: number | null; zone: string | null }
export const quoteCoupon = async (coupon: string) => await storeRequest(() => supabase.rpc('coupon_quote', { p_code: coupon })) as number | null
export type CheckoutDetails = { name: string; email: string; phone: string; whatsapp: string; state: string; city: string; address: string; instructions: string }
export const placeOrder = async (request: string, details: CheckoutDetails, lines: { variant_id: string; quantity: number }[], coupon: string) =>
  await storeRequest(() => supabase.rpc('place_order', { p_request: request, p_details: details, p_lines: lines, p_coupon: coupon })) as Order
export const trackOrder = async (reference: string, phone: string) =>
  await storeRequest(() => supabase.rpc('track_order', { p_reference: reference, p_phone: phone })) as Pick<Order, 'reference' | 'status'> & { order_status_history: TimelineEntry[] } | null
export const submitReview = async (product: string, rating: number, body: string) =>
  storeRequest(() => supabase.rpc('submit_review', { p_product: product, p_rating: rating, p_body: body }))
