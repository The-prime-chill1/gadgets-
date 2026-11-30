export type Category = { id: string; name: string; slug: string; description: string; image_url: string | null }
export type Brand = { id: string; name: string; slug: string }
export type Variant = {
  id: string; product_id: string; sku: string; price: number; previous_price: number | null; stock: number
  condition: 'new' | 'uk-used' | 'used'; options: Record<string, string>; color_hex?: string | null
  image_url: string | null; model_url: string | null; active: boolean; low_stock_at: number
}
export type ProductImage = { id: string; url: string; alt: string; label: string; position: number }
export type Product = {
  id: string; slug: string; name: string; description: string; featured: boolean; bestseller: boolean
  published: boolean; demo: boolean; cover_url: string | null; model_url: string | null
  warranty: string; delivery_info: string; specifications: Record<string, string>; created_at: string
  category_id: string; brand_id: string; categories: Category; brands: Brand
  product_variants: Variant[]; product_images: ProductImage[]
}
export type Settings = {
  store_name: string; logo_url: string; email: string; phone: string; whatsapp: string; address: string; hours: string
  instagram: string; facebook: string; tiktok: string; map_url: string; currency: string
  hero_title: string; hero_description: string; hero_product_slug: string; delivery_text: string; returns_text: string; terms_text: string
}
export type Promotion = { id: string; title: string; description: string; image_url: string; link: string; starts_at: string | null; ends_at: string | null; active: boolean }
export type Review = { id: string; product_id: string; display_name: string; rating: number; body: string; created_at: string; approved: boolean }
export type OrderItem = { id: string; variant_id: string | null; name: string; sku: string; options: Record<string,string>; image_url: string | null; quantity: number; unit_price: number }
export const statuses = ['pending','confirmed','processing','ready-for-delivery','shipped','delivered','cancelled'] as const
export type Status = typeof statuses[number]
export type TimelineEntry = { status: Status; created_at: string }
export type Order = {
  id: string; reference: string; user_id: string | null; customer_name: string; email: string; phone: string; whatsapp: string
  state: string; city: string; address: string; instructions: string; status: Status; payment_status: string; paid_at: string | null
  subtotal: number; delivery_fee: number | null; discount: number; total: number; currency: string; created_at: string
  order_items: OrderItem[]; order_status_history: TimelineEntry[]
}
export type CartLine = { variant_id: string; quantity: number; saved: boolean }
export type Delivery = { id: string; state: string; city: string; name: string; fee: number | null; active: boolean }
export type FAQ = { id: string; question: string; answer: string; position: number; active: boolean }
export type Profile = { id: string; full_name: string; email: string; phone: string; created_at: string }
export type Address = { id: string; user_id: string; label: string; state: string; city: string; address: string }
