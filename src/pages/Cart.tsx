import { Link } from 'react-router-dom'
import { ArrowRight, ShoppingBag, Trash2 } from 'lucide-react'
import { useBag } from '@/hooks/useBag'
import { useSettings } from '@/hooks/useCatalogue'
import { Empty, ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import { Image } from '@/components/common/Image'
import { conditionLabel, money, summary } from '@/lib/format'

export default function Cart() {
  const bag=useBag()
  const currency=useSettings().data?.currency
  return <div className="shell page"><Seo title="Shopping bag" privatePage /><div className="page-intro"><h1>Your bag<span>.</span></h1><p>Review your items and selected configurations.</p></div>
    {bag.busy || bag.cart.length>0 && bag.query.isPending ? <Spinner /> : bag.query.isError ? <ErrorMessage error={bag.query.error} retry={()=>void bag.query.refetch()} /> : !bag.items.length ? <Empty title="Your bag is empty"><Link className="button primary" to="/shop">EXPLORE THE STORE <ArrowRight size={16} /></Link></Empty> : <div className="order-grid">
    <div className="stack">{[false,true].map(saved => {
      const items=bag.items.filter(({line})=>line.saved===saved)
      return items.length ? <section className="panel" key={String(saved)}><h2>{saved?'Saved for later':'Shopping bag'}</h2>{items.map(({line,variant,product})=><div className="bag-line" key={line.variant_id}>
        <Image src={variant?.image_url ?? product?.cover_url ?? undefined} alt={product?.name || ''} />
        <div><h3>{product ? <Link to={'/product/'+product.slug+'?variant='+line.variant_id}>{product.name}</Link> : 'Unavailable item'}</h3>
          {variant && <p>{summary({...variant.options,condition:conditionLabel(variant.condition)})}</p>}
          {variant && <strong>{money(variant.price,currency)}</strong>}
          {!product || !variant || variant.stock < line.quantity ? <p className="accent">Available quantity: {variant?.stock ?? 0}</p> : null}
          <div className="line-actions"><button type="button" className="link-button" disabled={saved && (!variant?.stock || !product?.published)} onClick={()=>bag.setLine(line.variant_id,saved?Math.min(line.quantity,variant?.stock??0):line.quantity,!saved)}>{saved?'Move to bag':'Save for later'}</button><button className="icon-button" aria-label="Remove item" onClick={()=>bag.setLine(line.variant_id,0)}><Trash2 size={16} /></button></div></div>
        {!saved && <label className="quantity-label">Qty<input aria-label={`Quantity for ${product?.name ?? 'item'}`} type="number" min={1} max={Math.min(variant?.stock??1,20)} value={line.quantity} disabled={!variant?.stock} onChange={e=>bag.setLine(line.variant_id,Math.max(1,Math.min(variant?.stock??1,Number(e.target.value)||1)))} /></label>}
      </div>)}</section>:null
    })}</div>
    <aside className="panel order-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{money(bag.subtotal,currency)}</strong></div><div><span>Delivery</span><span>Calculated at checkout</span></div><div className="summary-total"><span>Estimated total</span><strong>{money(bag.subtotal,currency)}</strong></div>
      {bag.invalid && <p className="accent">Update unavailable items before checking out.</p>}
      {bag.active.length>0 && !bag.invalid ? <Link className="button primary" to="/checkout"><ShoppingBag size={17} /> CHECKOUT <ArrowRight size={16} /></Link> : <button className="button primary" disabled>CHECKOUT</button>}
      <Link className="text-link" to="/shop">Continue shopping <ArrowRight size={16} /></Link>
    </aside></div>}
  </div>
}
