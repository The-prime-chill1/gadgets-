import { useEffect, useRef, useState, type FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Dialog, Empty, ErrorMessage, Skeletons } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import ProductCard, { activeVariants } from '@/components/products/ProductCard'
import { getBrands, getCatalogue, getCategories, getPromotions, type Filters } from '@/services/store'
import { priceInMinorUnits, titleCase } from '@/lib/format'
import { storeDepartments } from '@/lib/site'
import type { Variant } from '@/types/store'

const fields = ['brand','condition','min','max','storage','ram','colour','availability'] as const
const conditions = [['new','Brand New'],['uk-used','UK Used'],['used','Used']]
const sorts = [['featured','Featured'],['newest','Newest'],['price-asc','Price: Low to High'],['price-desc','Price: High to Low'],['bestsellers','Best Selling'],['popular','Popular']]
const size = 12

export default function Shop({ deals = false }: { deals?: boolean }) {
  const { category: path } = useParams()
  const { hash } = useLocation()
  const searchField = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (hash === '#catalogue-search') searchField.current?.focus({preventScroll:true})
  }, [hash])
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const category = path ?? params.get('category') ?? ''
  const page = Math.max(0,Math.min(10000,parseInt(params.get('page') ?? '0',10) || 0))
  const sort = params.get('sort') || 'featured'
  const filters: Filters = { ...Object.fromEntries(fields.map(key=>[key,params.get(key) ?? ''])), category, q: params.get('q') ?? '', page, sort, section: deals ? 'deals' : '', limit:size }
  const query = useQuery({queryKey:['catalogue',filters], queryFn:()=>getCatalogue(filters), placeholderData:keepPreviousData})
  const categories = useQuery({queryKey:['categories'],queryFn:getCategories}).data ?? []
  const departments = categories.length ? categories.map(item => [item.slug, item.name]) : storeDepartments
  const brands = useQuery({queryKey:['brands'],queryFn:getBrands}).data ?? []
  const promotions = useQuery({queryKey:['promotions'],queryFn:getPromotions,enabled:deals}).data ?? []
  const title = deals ? 'Deals' : category ? (categories.find(c=>c.slug===category)?.name ?? titleCase(category)) : 'Shop all gadgets'
  const hasFilters = Boolean(filters.q || fields.some(key => filters[key]) || (!path && category))
  const minPrice = priceInMinorUnits(filters.min)
  const maxPrice = priceInMinorUnits(filters.max)
  const update = (key: string, val: string) => {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (val && !(key === 'page' && val === '0')) next.set(key,val); else next.delete(key)
    setParams(next)
  }
  const formSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    update('q',String(new FormData(e.currentTarget).get('search')).trim())
  }
  const select = (label: string, key: string, options: string[][]) => <label>{label}<select aria-label={label} value={params.get(key) ?? ''} onChange={e=>update(key,e.target.value)}><option value="">All</option>{options.map(([val,txt])=><option key={val} value={val}>{txt}</option>)}</select></label>
  const filtersForm = <div className="filter-fields">
    {!path && !deals && select('Category','category',departments)}
    {select('Brand','brand',brands.map(b=>[b.slug,b.name]))}
    {select('Condition','condition',conditions)}{select('Availability','availability',[['in','In stock'],['out','Out of stock']])}
    {(['storage','ram','colour','min','max'] as const).map(key => {
      const isPrice = key === 'min' || key === 'max'
      return <form key={key + ':' + (params.get(key) ?? '')} onSubmit={event=>{event.preventDefault();update(key,String(new FormData(event.currentTarget).get('value')).trim())}}>
        <label>{({min:'Minimum price',max:'Maximum price',ram:'RAM',storage:'Storage',colour:'Colour'})[key]}
          <span className="input-with-button"><input name="value" type={isPrice ? 'number' : 'text'} min={isPrice ? 0 : undefined} step={isPrice ? '0.01' : undefined}
            defaultValue={params.get(key) ?? ''} placeholder={key==='storage'?'e.g. 256GB':key==='ram'?'e.g. 16GB':key==='colour'?'e.g. Blue':'Any price'} /><button aria-label={`Apply ${key} filter`}><ArrowRight size={15} /></button></span>
        </label>
      </form>
    })}
    <button className="button subtle" type="button" onClick={()=>setParams({})}><X size={16} /> Clear all filters</button>
  </div>
  const matchVariants = (v: Variant) => (!filters.condition || v.condition===filters.condition)
    && (minPrice === null || v.price >= minPrice) && (maxPrice === null || v.price <= maxPrice)
    && (!filters.storage || v.options.storage?.toLowerCase()===filters.storage.toLowerCase()) && (!filters.ram || v.options.ram?.toLowerCase()===filters.ram.toLowerCase())
    && (!filters.colour || v.options.colour?.toLowerCase()===filters.colour.toLowerCase())
    && (!filters.availability || (filters.availability==='in'?v.stock>0:v.stock===0))
    && (!deals || Boolean(v.previous_price) || v.condition==='uk-used')
  return <div className="shell page shop-page">
    <Seo title={title} /><div className="breadcrumb"><Link to="/">Home</Link><span>/</span>{path && <><Link to="/shop">Shop</Link><span>/</span></>}{title}</div>
    <div className="page-intro"><div className="eyebrow section-eyebrow">THE CHILL GADGETS STORE</div><h1>{title}<span>.</span></h1><p>Find your next upgrade across new, used and UK-used devices.</p></div>
    {!deals && <nav aria-label="Shop categories" className="shop-departments">
      {[['', 'All gadgets'], ...departments].map(([slug, name]) => {
        const next = new URLSearchParams(params)
        next.delete('category')
        next.delete('page')
        return <Link key={slug} to={{ pathname: slug ? '/shop/' + slug : '/shop', search: next.toString() }}
          aria-current={category === slug ? 'page' : undefined}>{name}</Link>
      })}
    </nav>}
    {promotions.length > 0 && <div className="promo-grid">{promotions.map(p=><article key={p.id} className="promo">{p.image_url && <img src={p.image_url} alt="" />}<h3>{p.title}</h3><p>{p.description}</p>{p.link.startsWith('/') && !p.link.startsWith('//') && p.link!=='/deals' && <Link className="text-link" to={p.link}>Explore offer <ArrowRight size={15} /></Link>}</article>)}</div>}
    <div className="shop-toolbar">
      <form className="search-form" onSubmit={formSearch} key={filters.q}><input ref={searchField} id="catalogue-search" defaultValue={filters.q} name="search" placeholder="Search products" aria-label="Search catalogue" maxLength={120} /><button className="icon-button" aria-label="Search catalogue"><Search size={19} /></button></form>
      <button type="button" className="button subtle mobile-filter" onClick={()=>setDrawer(true)}><SlidersHorizontal size={16} /> Filters</button>
      <label className="sort-field"><span>Sort</span><select aria-label="Sort products" value={sort} onChange={e=>update('sort',e.target.value)}>{sorts.map(([id,label])=><option value={id} key={id}>{label}</option>)}</select><ChevronDown size={14} /></label>
    </div>
    <div className="shop-layout"><aside className="shop-filters"><h2><SlidersHorizontal size={18} /> Filters</h2>{filtersForm}</aside>
      <div>{query.isPending ? <Skeletons count={6} /> : query.isError ? <ErrorMessage error={query.error} retry={()=>void query.refetch()} /> : <>
        {query.data.total > 0 && <p className="result-count" aria-live="polite">{query.data.total} {query.data.total === 1 ? 'product' : 'products'}</p>}
        {query.data.items.length > 0 ? <div className="product-grid shop-grid">{query.data.items.map(p=><ProductCard product={p} key={p.id} variants={activeVariants(p).filter(matchVariants)} />)}</div>
          : hasFilters ? <Empty title="No products match your filters"><button className="button subtle" onClick={()=>setParams({})}>Clear filters</button></Empty>
          : path || deals ? <Empty title={deals ? 'No active deals' : 'No products in this category'}><Link className="button subtle" to="/shop">Browse all gadgets</Link></Empty>
          : <Empty title="No products listed yet" text="Contact the store to ask about availability."><Link className="button subtle" to="/contact">Contact the store</Link></Empty>}
        {(page > 0 || query.data.total > size) && <div className="pagination"><button className="button subtle" disabled={!page || query.isFetching} onClick={()=>update('page',String(page-1))}><ArrowLeft size={16} /> Previous</button><span>Page {page+1}</span><button className="button subtle" disabled={(page+1)*size>=query.data.total || query.isFetching} onClick={()=>update('page',String(page+1))}>Next <ArrowRight size={16} /></button></div>}
      </>}</div>
    </div>
    {drawer && <Dialog title="Product filters" close={()=>setDrawer(false)} className="nav-drawer">{filtersForm}<button type="button" className="button primary" onClick={()=>setDrawer(false)}>Show results <ArrowRight size={16} /></button></Dialog>}
  </div>
}
