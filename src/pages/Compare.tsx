import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useStore } from '@/hooks/useStore'
import { useSettings } from '@/hooks/useCatalogue'
import { getProductsById } from '@/services/store'
import { Empty, ErrorMessage, Spinner } from '@/components/common/Feedback'
import { Image } from '@/components/common/Image'
import Seo from '@/components/common/Seo'
import { activeVariants, preferredVariant } from '@/components/products/ProductCard'
import { conditionLabel, money } from '@/lib/format'

export default function Compare() {
  const {compare,toggleCompare}=useStore()
  const currency=useSettings().data?.currency
  const query=useQuery({queryKey:['compare',compare],queryFn:()=>getProductsById(compare),enabled:compare.length>0})
  const rows=['Display','Processor','RAM','Storage','Graphics','Camera','Battery','Condition','Price']
  const items=(query.data??[]).map(p=>({p,v:preferredVariant(activeVariants(p))}))
  return <div className="shell page"><Seo title="Compare products" /><div className="page-intro"><h1>Compare products<span>.</span></h1><p>See up to four products side by side.</p></div>
    {!compare.length ? <Empty title="No products selected" text="Add devices to compare from their product pages."><Link className="button primary" to="/shop">Shop products</Link></Empty> : query.isPending ? <Spinner /> : query.isError ? <ErrorMessage error={query.error} /> : <>
      {compare.filter(id=>!items.some(({p})=>p.id===id)).map(id=><button className="button subtle" key={id} onClick={()=>toggleCompare(id)}><X size={15} /> Remove unavailable product</button>)}
      {items.length>0 && <div className="table-wrap"><table className="compare-table"><thead><tr><th scope="col">Specification</th>{items.map(({p,v})=><th scope="col" key={p.id}><button aria-label={'Remove '+p.name} className="icon-button" onClick={()=>toggleCompare(p.id)}><X size={17} /></button><Link to={'/product/'+p.slug}><Image src={v?.image_url ?? p.cover_url ?? undefined} alt={p.name} />{p.name}</Link></th>)}</tr></thead><tbody>{rows.map(row=><tr key={row}><th scope="row">{row}</th>{items.map(({p,v})=><td key={p.id}>{v && row==='Price'?money(v.price,currency):v && row==='Condition'?conditionLabel(v.condition):v?.options[row.toLowerCase()] ?? Object.entries(p.specifications).find(([key])=>key.toLowerCase()===row.toLowerCase())?.[1] ?? '—'}</td>)}</tr>)}</tbody></table></div>}
    </>}
  </div>
}
