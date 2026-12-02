import { supabase } from '@/lib/supabase'
import { checked, type CheckoutDetails } from './store'
import type { Brand, Order, Product, ProductImage, Profile, Status, Variant } from '@/types/store'

type Row = Record<string, unknown>
export const adminTables = ['categories','brands','promotions','coupons','delivery_zones','faqs','reviews','site_settings','contact_messages','newsletter_subscribers'] as const
export type AdminTable = typeof adminTables[number]
const fields = (table: AdminTable) => table==='reviews' ? 'id,product_id,display_name,rating,body,approved,created_at' : '*'
export async function getAdminRows(table: AdminTable, page = 0, limit = 30) {
  const query = await supabase.from(table).select(fields(table),{count:'exact'}).order(table==='newsletter_subscribers'?'email':'id').range(page*limit,(page+1)*limit-1)
  const rows = checked(query) as unknown as Row[]
  return { rows, count: query.count??0 }
}
export const saveAdminRow = async (table: AdminTable, emailOrId: string|boolean|null, row: Row) =>
  checked(await (emailOrId===null ? supabase.from(table).insert(row) : supabase.from(table).update(row).eq('id',emailOrId)))
export async function deleteAdminRow(table: AdminTable, id: string) {
  const key = table === 'newsletter_subscribers' ? 'email' : 'id'
  const result = await supabase.from(table).delete().eq(key, id).select(key).maybeSingle()
  if (result.error?.code === '23503' && (table === 'brands' || table === 'categories')) {
    throw new Error('This entry is linked to products. Choose a different brand or category for those products first.')
  }
  if (!checked(result)) throw new Error('This entry is no longer available to delete.')
}
export async function addProductBrand(name: string, slug: string) {
  const result = await supabase.from('brands').insert({ name, slug }).select('*').single()
  if (result.error?.code === '23505') {
    return checked(await supabase.from('brands').select('*').eq('slug', slug).single()) as Brand
  }
  return checked(result) as Brand
}
export async function getAdminProducts(search = '',page = 0) {
  let query=supabase.from('products').select('*,categories(*),brands(*),product_images(*),product_variants(*)',{count:'exact'}).order('created_at',{ascending:false})
  if(search.trim()) query=query.ilike('name',`%${search.trim().replaceAll('%','').replaceAll('_','')}%`)
  const result=await query.range(page*30,page*30+29)
  return {rows:checked(result) as Product[],count:result.count??0}
}
export const getAdminProduct = async (id: string) =>
  checked(await supabase.from('products').select('*,categories(*),brands(*),product_images(*),product_variants(*)').eq('id',id).maybeSingle()) as Product|null
export async function saveProduct(id: string, row: Row, createDraft = false) {
  const products = supabase.from('products')
  const request = createDraft ? products.upsert({ ...row, id }, { onConflict: 'id' }) : products.update(row).eq('id', id)
  const product = checked(await request.select('id').single())
  if(!product) throw new Error('The product could not be saved.')
  return product.id as string
}
export const cloneProduct = async (id:string) => checked(await supabase.rpc('duplicate_product',{p_id:id})) as string
export const deleteProduct = async (id:string) => checked(await supabase.from('products').delete().eq('id',id))
export const saveVariant = async (product_id:string,id:string|null,row:Row) =>
  checked(await (id?supabase.from('product_variants').update(row).eq('id',id):supabase.from('product_variants').insert({...row,product_id})))
export const saveFirstVariant = async (productId: string, variantId: string, row: Row) =>
  checked(await supabase.from('product_variants').upsert(
    { ...row, id: variantId, product_id: productId },
    { onConflict: 'id', ignoreDuplicates: true },
  ))
export const deleteVariant = async (id:string) => checked(await supabase.from('product_variants').delete().eq('id',id))
export const saveImage = async (product_id:string,row:Omit<ProductImage,'id'>) => checked(await supabase.from('product_images').insert({...row,product_id}))
export const deleteImage = async (id:string) => checked(await supabase.from('product_images').delete().eq('id',id))
export const updateStatus = async (id:string,status:Status) => checked(await supabase.rpc('set_order_status',{p_id:id,p_status:status}))
export const deleteOrder = async (id:string) => checked(await supabase.rpc('delete_order',{p_id:id}))
export const deleteOrderCustomer = async (email:string) => checked(await supabase.rpc('delete_order_customer',{p_email:email}))
export const adjustStock = async (id:string,delta:number,reason:string) => checked(await supabase.rpc('adjust_stock',{p_variant:id,p_delta:delta,p_reason:reason}))
export async function getAdminOrders(filters:{search?:string;status?:string;date?:string;page?:number;user?:string;email?:string}={}) {
  let query=supabase.from('orders').select('*,order_items(*),order_status_history(*)',{count:'exact'}).order('created_at',{ascending:false}).order('id',{ascending:false})
  if(filters.search?.trim()){
    const value=filters.search.trim().replace(/[%,_()"'\\]/g,'')
    if(value) query=query.or(`customer_name.ilike.%${value}%,reference.ilike.%${value}%,email.ilike.%${value}%,phone.ilike.%${value}%`)
  }
  if(filters.status) query=query.eq('status',filters.status)
  if(filters.user) query=query.eq('user_id',filters.user)
  if(filters.email) query=query.eq('email',filters.email)
  if(filters.date) {
    const date=new Date(filters.date+'T00:00:00+01:00')
    query=query.gte('created_at',date.toISOString()).lt('created_at',new Date(date.getTime()+86400000).toISOString())
  }
  const page=filters.page??0
  const result=await query.range(page*30,page*30+29)
  return {rows:checked(result) as Order[],count:result.count??0}
}
export const createStaffOrder = async (request: string, details: CheckoutDetails, lines: {variant_id: string; quantity: number}[]) =>
  checked(await supabase.rpc('create_staff_order', {p_request: request, p_details: details, p_lines: lines})) as string

export async function findOrderVariants(sku = '') {
  let query = supabase.from('product_variants').select('id,sku,stock,products!inner(name,published,demo)')
    .eq('active',true).gt('stock',0).eq('products.published',true).eq('products.demo',false).order('sku').limit(50)
  const term = sku.trim().replace(/[%_]/g,'')
  if (term) query = query.ilike('sku', '%' + term + '%')
  return checked(await query) as unknown as {id:string;sku:string;stock:number;products:{name:string}}[]
}
export type AdminCustomer = Profile & { order_count: number; order_email?: string }
export const getCustomers = async (page: number) =>
  checked(await supabase.rpc('admin_customers', { p_page: page })) as { rows: AdminCustomer[]; count: number }
export async function getInventory(search:string,page:number) {
  let query=supabase.from('product_variants').select('*,products(name)',{count:'exact'}).order('stock').order('sku')
  if(search.trim()) query=query.ilike('sku',`%${search.trim().replaceAll('%','').replaceAll('_','')}%`)
  const response=await query.range(page*30,page*30+29)
  return {rows:checked(response) as (Variant & {products:{name:string}})[],count:response.count??0}
}
export const getStockHistory = async (id:string) => checked(await supabase.from('inventory_movements').select('*').eq('variant_id',id).order('created_at',{ascending:false}).limit(40)) as {id:string;created_at:string;change:number;stock_after:number;reason:string}[]
export type AdminOverview = {
  products:number; customers:number; orders:number; pending:number; completed:number; low:number; out:number;
  revenue:{currency:string;amount:number}[]; status:{name:string;value:number}[];
  trend:{date:string;amount:number;currency:string}[];
  best:{name:string;units:number}[]; categories:{name:string;units:number}[];
  recent_orders:Pick<Order,'id'|'reference'|'status'|'created_at'>[]; recent_customers:Profile[];
}
export const getOverview = async () => checked(await supabase.rpc('admin_overview')) as AdminOverview
