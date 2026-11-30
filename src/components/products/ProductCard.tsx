import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Eye, Heart, ShoppingBag } from 'lucide-react'
import { Dialog } from '@/components/common/Feedback'
import { Image } from '@/components/common/Image'
import { conditionLabel, money } from '@/lib/format'
import type { Product, Variant } from '@/types/store'
import { useStore } from '@/hooks/useStore'
import { useSettings } from '@/hooks/useCatalogue'
import { ProductConfiguration } from './ProductConfiguration'

export const activeVariants = (product: Product) => product.product_variants.filter(v => v.active).sort((a,b) => a.price - b.price)
export const preferredVariant = (variants: Variant[]) => variants.find(v => v.stock > 0) ?? variants[0]

export default function ProductCard({ product, variants = activeVariants(product) }: { product: Product; variants?: Variant[] }) {
  const [quick, setQuick] = useState(false)
  const { wishlist, toggleWish, add, busy } = useStore()
  const currency = useSettings().data?.currency
  const preferred = preferredVariant(variants)
  const selected = wishlist.includes(product.id)
  const route = '/product/' + product.slug + (preferred ? '?variant=' + preferred.id : '')
  const colors = [...new Map(variants.filter(v => v.color_hex).map(v => [v.color_hex, v.options.colour])).entries()]
  return <article className="product-card">
    <div className="product-media">
      <Link to={route} aria-label={'View ' + product.name}><Image src={preferred?.image_url ?? product.cover_url ?? undefined} alt={product.name} /></Link>
      <div className="badge-row">{product.demo && <span className="badge">Demo</span>}{preferred?.previous_price && <span className="badge sale">Sale</span>}{product.featured && <span className="badge">Featured</span>}</div>
      <button type="button" className="icon-button wishlist-action" aria-label={selected ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={selected} disabled={busy} onClick={() => toggleWish(product.id)}><Heart size={18} fill={selected ? 'currentColor' : 'none'} /></button>
    </div>
    <div className="product-copy">
      <div className="product-meta"><span>{product.brands.name}</span>{preferred && <span>{conditionLabel(preferred.condition)}</span>}</div>
      <h3><Link to={route}>{product.name}</Link></h3>
      <div className="product-prices">{preferred ? <><strong>{money(preferred.price,currency)}</strong>{preferred.previous_price && <del>{money(preferred.previous_price,currency)}</del>}</> : <span>Price unavailable</span>}</div>
      <div className="product-meta stock-row"><span className={preferred?.stock ? 'in-stock' : ''}>{preferred?.stock ? 'In stock' : 'Unavailable'}</span><div>{colors.map(([color,label]) => <span className="mini-swatch" key={color} title={label} style={{ background: color ?? undefined }} />)}</div></div>
      <div className="product-actions"><Link to={route} className="button subtle">VIEW PRODUCT <ArrowUpRight size={14} /></Link>
        <button type="button" className="icon-button" title="Quick view" aria-label={'Quick view ' + product.name} onClick={() => setQuick(true)}><Eye size={17} /></button>
        <button type="button" className="icon-button" title="Add to bag" aria-label={'Add ' + product.name + ' to bag'} disabled={busy || product.demo || !preferred?.stock} onClick={() => variants.length > 1 ? setQuick(true) : preferred && add(preferred.id,1,preferred.stock)}><ShoppingBag size={17} /></button>
      </div>
    </div>
    {quick && <Dialog title={product.name} close={() => setQuick(false)} className="quick-view"><ProductConfiguration product={product} initial={preferred?.id} quick /><Link className="text-link" to={route} onClick={() => setQuick(false)}>Full product details <ArrowUpRight size={15} /></Link></Dialog>}
  </article>
}
