import { lazy, Suspense, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowUpRight, Star } from 'lucide-react'
import { ProductConfiguration } from '@/components/products/ProductConfiguration'
import { preferredVariant, activeVariants } from '@/components/products/ProductCard'
import { ErrorBoundary, ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import { getProduct, getReviews, submitReview } from '@/services/store'
import { useSettings } from '@/hooks/useCatalogue'
import { useAuth } from '@/hooks/useAuth'
import { useReducedMotion } from 'framer-motion'
import { titleCase } from '@/lib/format'
import { getSiteOrigin } from '@/lib/site'
import { conceptFinishes, conceptImage } from '@/components/three/showcaseFinishes'

const ConceptScene = lazy(()=>import('@/components/three/ConceptScene'))
function Concept() {
  const [params] = useSearchParams()
  const finish = conceptFinishes.find(item => item.slug === params.get('finish')) ?? conceptFinishes[0]
  const progress = useRef(0)
  const [turn,setTurn] = useState(0)
  const [ready,setReady] = useState(false)
  const [inspect,setInspect] = useState(false)
  const reduced = useReducedMotion()
  return <section className="shell page">
    <Seo />
    <div className="breadcrumb"><Link to="/">Home</Link> / iPhone 18 Pro Max concept</div>
    <div className="product-detail"><div className="detail-visual concept-preview">
      <img src={conceptImage(finish)} alt={finish.name + ' iPhone 18 Pro Max concept'} className="hero-poster" fetchPriority="high" />
      {inspect && <div className={`hero-canvas ${ready?'is-ready':''}`}><ErrorBoundary fallback={null}><Suspense fallback={null}><ConceptScene finish={finish.material} progress={progress} single showcase onReady={()=>setReady(true)} /></Suspense></ErrorBoundary></div>}
    </div>
    <div className="detail-copy"><span className="eyebrow section-eyebrow">3D DESIGN STUDY</span><h1>iPhone 18 Pro Max concept</h1><p>Explore an independent iPhone-inspired design in {finish.name}.</p>
      <nav className="options concept-finishes" aria-label="Concept finishes">{conceptFinishes.map(option =>
        <Link key={option.slug} to={'?finish=' + option.slug} aria-current={option.slug === finish.slug ? 'page' : undefined}>
          <span className="concept-swatch" style={{ backgroundColor: option.swatch }} />{option.name}
        </Link>
      )}</nav>
      {(inspect || !reduced) && <button type="button" className="button subtle" onClick={() => { setInspect(!inspect); setReady(false) }}>{inspect ? 'Show image' : 'Inspect 3D concept'}</button>}
      {inspect && ready && <label>Rotate the concept<input type="range" min={0} max={100} value={turn} onChange={e=>{const value=Number(e.target.value);setTurn(value); progress.current=value/100}} /></label>}
      <Link className="button primary" to="/shop/phones">SHOP AVAILABLE PHONES <ArrowUpRight size={17} /></Link></div></div>
  </section>
}

function Reviews({ id }: { id: string }) {
  const {user}=useAuth()
  const reviews=useQuery({queryKey:['reviews',id],queryFn:()=>getReviews(id)})
  const mutation=useMutation({mutationFn:({rating,body}:{rating:number;body:string})=>submitReview(id,rating,body)})
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    mutation.mutate({rating:Number(data.get('rating')),body:String(data.get('body'))})
  }
  return <section className="product-information"><h2>Customer reviews</h2>
    {reviews.isError && <ErrorMessage error={reviews.error} />}
    {reviews.isSuccess && !reviews.data.length && <p className="muted">No published reviews for this product yet.</p>}
    <div className="promo-grid">{reviews.data?.map(review=><article className="review-card" key={review.id}><div className="stars" aria-label={review.rating+' out of 5 stars'}>{Array.from({length:review.rating},(_,i)=><Star key={i} size={16} fill="currentColor" />)}</div><p>{review.body}</p><strong>{review.display_name}</strong><small>Verified purchase · {new Date(review.created_at).toLocaleDateString('en-NG')}</small></article>)}</div>
    {user && <details><summary>Write a verified purchase review</summary><form className="stack" onSubmit={submit}><label>Rating<select name="rating">{[5,4,3,2,1].map(r=><option key={r} value={r}>{r} out of 5</option>)}</select></label><label>Your review<textarea name="body" required minLength={5} maxLength={1500} /></label><button className="button primary" disabled={mutation.isPending}>Submit review</button>{mutation.isError && <ErrorMessage error={mutation.error} />}{mutation.isSuccess && <p role="status">Your review is awaiting moderation.</p>}</form></details>}
  </section>
}

export default function Product() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const currency = useSettings().data?.currency ?? 'NGN'
  const query = useQuery({queryKey:['product',slug],queryFn:()=>getProduct(slug),enabled:slug!=='iphone-18-concept'})
  if (slug==='iphone-18-concept') return <Concept />
  if (query.isPending) return <div className="shell page"><Spinner label="Loading product" /></div>
  if (query.isError) return <div className="shell page"><ErrorMessage error={query.error} retry={()=>void query.refetch()} /></div>
  const p=query.data
  if (!p) return <div className="shell page"><Seo title="Product unavailable" privatePage /><div className="page-intro"><h1>Product unavailable<span>.</span></h1></div><Link to="/shop" className="button primary">Explore the store</Link></div>
  const v=preferredVariant(activeVariants(p))
  const origin = getSiteOrigin(import.meta.env.VITE_SITE_URL)
  const productUrl = new URL('/product/' + encodeURIComponent(p.slug), origin).href
  const productImage = v?.image_url || p.cover_url
  let image: string | undefined
  if (productImage) {
    try {
      const candidate = new URL(productImage, origin)
      if (candidate.protocol === 'https:') image = candidate.href
    } catch { image = undefined }
  }
  const structured=p.demo?undefined:{'@context':'https://schema.org','@type':'Product',name:p.name,description:p.description,image,brand:{'@type':'Brand',name:p.brands.name},sku:v?.sku,offers:v?{'@type':'Offer',url:productUrl,price:v.price/100,priceCurrency:currency,availability:'https://schema.org/'+(v.stock?'InStock':'OutOfStock')}:undefined}
  return <div className="shell page">
    <Seo title={p.name} description={p.description} structured={structured} product privatePage={p.demo} />
    <div className="breadcrumb"><Link to="/">Home</Link><span>/</span><Link to={'/shop/'+p.categories.slug}>{p.categories.name}</Link><span>/</span>{p.name}</div>
    <ProductConfiguration key={p.id + ':' + params.get('variant')} product={p} initial={params.get('variant') ?? undefined} />
    {(Object.keys(p.specifications).length > 0 || p.warranty || p.delivery_info) && <section className="product-information"><h2>Product information</h2><dl className="specs">{Object.entries({...p.specifications,warranty:p.warranty,delivery:p.delivery_info}).filter(([,value])=>value).map(([key,value])=><div key={key}><dt>{titleCase(key)}</dt><dd>{value}</dd></div>)}</dl></section>}
    <Reviews id={p.id} />
  </div>
}
