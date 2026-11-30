import { lazy, Suspense, useState } from 'react'
import { Heart, Scale, ShoppingBag } from 'lucide-react'
import { useStore } from '@/hooks/useStore'
import { useSettings } from '@/hooks/useCatalogue'
import { conditionLabel, money, titleCase } from '@/lib/format'
import type { Product } from '@/types/store'
import { Image } from '@/components/common/Image'
import { activeVariants, preferredVariant } from './ProductCard'

const Viewer = lazy(() => import('./ProductViewer'))

export function ProductConfiguration({ product, initial, quick = false }: { product: Product; initial?: string; quick?: boolean }) {
  const variants = activeVariants(product)
  const [choice, setChoice] = useState(initial)
  const [quantity, setQuantity] = useState(1)
  const { add, toggleWish, toggleCompare, compare, wishlist, busy } = useStore()
  const currency = useSettings().data?.currency
  const variant = variants.find(v => v.id === choice) ?? preferredVariant(variants)
  const keys = [...new Set(variants.flatMap(v => Object.keys(v.options ?? {})))].filter(k => !['cosmetic-condition','physical-defects','included-accessories','battery-health','warranty'].includes(k))
  const current = variant ? { ...variant.options, condition: variant.condition } : {}
  const getValue = (key: string, item: typeof variant) => key === 'condition' ? item?.condition : item?.options[key]
  const pick = (key: string, value: string) => {
    const candidates = variants.filter(v => getValue(key,v) === value)
    const score = (v: typeof variant) => Object.entries(current).filter(([k,c]) => k !== key && getValue(k,v) === c).length * 2 + (v && v.stock > 0 ? 1 : 0)
    const item = candidates.sort((a,b) => score(b) - score(a))[0]
    setChoice(item?.id)
    setQuantity(1)
  }
  const image = variant?.image_url ?? product.cover_url ?? undefined
  const model = variant?.model_url ?? product.model_url ?? undefined
  const wish = wishlist.includes(product.id), compared = compare.includes(product.id)
  return <div className={`product-detail ${quick ? 'quick-detail' : ''}`}>
    {quick ? <div className="detail-visual"><Image src={image} alt={product.name} /></div> : <Suspense fallback={<div className="detail-visual"><Image src={image} alt={product.name} /></div>}>
      <Viewer image={image} model={model} name={product.name} images={product.product_images} finish={variant?.color_hex ?? undefined} />
    </Suspense>}
    <div className="detail-copy">
      <div className="eyebrow">{product.brands.name} / {product.categories.name}</div>
      {!quick && <h1>{product.name}</h1>}
      {product.demo && <span className="badge">Development demo</span>}
      <div className="detail-price">{variant && <><strong>{money(variant.price,currency)}</strong>{variant.previous_price && <del>{money(variant.previous_price,currency)}</del>}</>}</div>
      <p>{product.description}</p>
      {variant && <><div className="product-meta"><span>SKU {variant.sku}</span><span className={variant.stock ? 'in-stock' : ''}>{variant.stock ? `${variant.stock} available` : 'Out of stock'}</span></div>
        <div className="variant-fields">{['condition',...keys].map(key => {
          const values = [...new Set(variants.map(v => getValue(key,v)).filter((v): v is string => Boolean(v)))]
          return <fieldset key={key}><legend>{titleCase(key)}</legend><div className="options">{values.map(value => <button key={value} type="button" aria-pressed={getValue(key,variant) === value} onClick={() => pick(key,value)}>{key === 'condition' ? conditionLabel(value) : value}</button>)}</div></fieldset>
        })}</div>
        <div className="purchase-actions"><label className="quantity-label">Quantity<input aria-label="Quantity" type="number" min={1} max={Math.min(20,variant.stock)} value={quantity} disabled={!variant.stock} onChange={e => setQuantity(Math.max(1,Math.min(variant.stock,20,Number(e.target.value) || 1)))} /></label>
          <button type="button" className="button primary" disabled={busy || !variant.stock || product.demo} onClick={() => add(variant.id,quantity,variant.stock)}><ShoppingBag size={17} /> {product.demo ? 'DEMO ITEM' : 'ADD TO CART'}</button>
          <button type="button" className="icon-button" aria-label="Toggle wishlist" aria-pressed={wish} disabled={busy} onClick={() => toggleWish(product.id)}><Heart size={20} fill={wish ? 'currentColor' : 'none'} /></button>
          <button type="button" className="icon-button" aria-label="Toggle comparison" aria-pressed={compared} onClick={() => toggleCompare(product.id)}><Scale size={20} /></button>
        </div>
        {!quick && variant.condition !== 'new' && <dl className="specs">{['battery-health','cosmetic-condition','physical-defects','included-accessories','warranty'].filter(k => variant.options[k]).map(k => <div key={k}><dt>{titleCase(k)}</dt><dd>{variant.options[k]}</dd></div>)}</dl>}
      </>}
    </div>
  </div>
}
