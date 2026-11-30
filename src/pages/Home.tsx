import { useRef, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Headphones, ShieldCheck, Truck, BadgeCheck, Mail, Star, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import Hero from '@/components/three/Hero'
import { useCatalogue, useSettings } from '@/hooks/useCatalogue'
import { getCategories, getPromotions, getReviews, StoreSetupError, subscribe, type Filters } from '@/services/store'
import { ErrorMessage, Skeletons } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import ProductCard from '@/components/products/ProductCard'
import { conceptImage, iphoneFinishes } from '@/components/three/showcaseFinishes'

const categories = [
  { slug: 'phones', name:'Phones', copy:'Premium smartphones for every need.', href:'/shop/phones' },
  { slug: 'laptops', name:'Laptops', copy:'Power for work, school and creativity.', href:'/shop/laptops' },
  { slug: 'accessories', name:'Accessories', copy:'Complete your technology setup.', href:'/shop/accessories' },
  { slug: 'uk-used', name:'UK Used', copy:'Quality devices. Better value.', href:'/shop?condition=uk-used' },
]
const collections: { title: string; kicker: string; url: string; filters: Filters }[] = [
  { title: 'New arrivals', kicker:'JUST IN', url:'/shop?sort=newest', filters:{sort:'newest'} },
  { title: 'Featured phones', kicker:'SMARTPHONES', url:'/shop/phones', filters:{category:'phones',section:'featured'} },
  { title: 'Premium laptops', kicker:'LAPTOPS', url:'/shop/laptops', filters:{category:'laptops'} },
  { title: 'UK-used deals', kicker:'BETTER VALUE', url:'/shop?condition=uk-used', filters:{section:'uk-used'} },
  { title: 'Accessories', kicker:'THE ESSENTIALS', url:'/shop/accessories', filters:{category:'accessories'} },
  { title: 'Best sellers', kicker:'CUSTOMER FAVOURITES', url:'/shop?sort=bestsellers', filters:{section:'bestsellers'} },
]
const benefits = [
  { Icon:BadgeCheck,title:'New & UK-used',copy:'Find the right fit for your budget'},
  { Icon:ShieldCheck,title:'Secure order placement',copy:'Your details stay protected'},
  { Icon:Truck,title:'Delivery options',copy:'See your options at checkout'},
  { Icon:Headphones,title:'WhatsApp support',copy:'Confirm your order with us'},
]
function Collection({ title, kicker, url, filters, showEmpty }: typeof collections[number] & { showEmpty?: boolean }) {
  const query = useCatalogue({ ...filters, limit: 4 })
  if (!showEmpty && !query.data?.items.length) return null
  return <section className="home-section shell">
    <div className="section-heading"><div><div className="eyebrow section-eyebrow">{kicker}</div><h2>{title}</h2></div><Link className="text-link" to={url}>View collection <ArrowUpRight size={17} /></Link></div>
    {query.isPending ? <Skeletons /> : query.isError ? <div className="inline-empty"><p>{query.error instanceof StoreSetupError ? query.error.message : 'The catalogue is currently unavailable.'}</p><button className="button subtle" type="button" onClick={() => void query.refetch()}>Try again <ArrowRight size={15} /></button></div> : query.data.items.length ? <div className="product-grid">{query.data.items.map(product => <ProductCard key={product.id} product={product} />)}</div> : <div className="inline-empty"><p>New products will appear here as they arrive.</p><Link className="button subtle" to={url}>Browse the store <ArrowRight size={15} /></Link></div>}
  </section>
}

function Newsletter() {
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState<Error>()
  const [busy, setBusy] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email'))
    setBusy(true); setFeedback(''); setError(undefined)
    try { await subscribe(email); form.current?.reset(); setFeedback('You’re subscribed.') }
    catch (e) { setError(e as Error) } finally { setBusy(false) }
  }
  return <section className="newsletter"><div className="shell newsletter-layout"><div><div className="eyebrow"><Mail size={15} /> THE CHILL LIST</div><h2>Good tech. In your inbox.</h2><p>Get updates on new arrivals and store offers.</p></div>
    <div><form ref={form} onSubmit={join}><input name="email" type="email" aria-label="Email address" placeholder="Your email address" required maxLength={254} /><button className="button primary" disabled={busy}>SUBSCRIBE <ArrowRight size={17} /></button></form>{feedback && <p role="status">{feedback}</p>}{error && <ErrorMessage error={error} />}</div>
  </div></section>
}

function IPhoneFinishes() {
  return <section className="phone-finishes">
    <div className="shell phone-finishes-layout">
      <div className="phone-finishes-art">
        <img src="/images/iphone-finish-lineup.webp" width={552} height={608} alt="Reference artwork showing four iPhone concept finishes" loading="lazy" decoding="async" />
        <img src="/images/iphone-air-reference.webp" width={454} height={506} alt="iPhone Air in Sky Blue, shown from the front, back and side" loading="lazy" decoding="async" />
      </div>
      <div>
        <div className="section-heading"><h2>iPhone finishes<span>.</span></h2></div>
        <dl className="iphone-finish-rows">{iphoneFinishes.map(({ model, finishes, to }) => <div key={model}>
          <dt><Link to={to}>{model}<ArrowUpRight size={14} /></Link></dt>
          <dd>{finishes.map(({ name, swatch }) => <span key={name}><i aria-hidden="true" style={{ background: swatch }} />{name}</span>)}</dd>
        </div>)}</dl>
      </div>
    </div>
  </section>
}

export default function Home() {
  const settings = useSettings().data
  const dbCategories = useQuery({queryKey:['categories'],queryFn:getCategories}).data ?? []
  const promotions = useQuery({queryKey:['promotions'],queryFn:getPromotions}).data ?? []
  const reviews = useQuery({queryKey:['reviews'],queryFn:()=>getReviews()}).data ?? []
  const reduced = useReducedMotion()
  return <>
    <Seo title="" image={conceptImage()} /><Hero settings={settings} />
    <section className="trust-strip" aria-label="Shopping benefits"><div className="shell trust-grid">{benefits.map(({Icon,title,copy}) => <div key={title}><span className="trust-icon"><Icon size={22} strokeWidth={1.65} /></span><span><strong>{title}</strong><small>{copy}</small></span></div>)}</div></section>
    <section id="categories" className="category-section"><div className="shell">
      <div className="section-heading"><div><div className="eyebrow section-eyebrow"><Zap size={13} fill="currentColor" /> FIND YOUR NEXT UPGRADE</div><h2>Shop by category<span>.</span></h2></div><Link className="text-link" to="/shop">Explore all products <ArrowUpRight size={17} /></Link></div>
      <div className="category-grid">{categories.map((category,index) => {
        const record = dbCategories.find(c => c.slug === category.slug)
        return <motion.div key={category.slug} initial={false} whileHover={reduced ? {} : { y: -4 }} transition={{duration:.2}} className={`category-tile tile-${index}`}>
          <Link to={category.href}><img src={record?.image_url || '/images/' + category.slug + '.webp'} alt="" loading="lazy" /><div><h3>{record?.name || category.name}</h3><p>{record?.description || category.copy}</p></div><span className="category-arrow"><ArrowUpRight size={19} /></span></Link>
        </motion.div>
      })}</div>
    </div></section>
    <IPhoneFinishes />
    {collections.map((collection,i) => <Collection key={collection.title} {...collection} showEmpty={i===0} />)}
    {promotions.length > 0 && <section className="shell home-section"><div className="section-heading"><div><div className="eyebrow section-eyebrow">OFFERS</div><h2>Promotions</h2></div></div><div className="promo-grid">{promotions.map(p => <article className="promo" key={p.id}>{p.image_url && <img src={p.image_url} alt="" loading="lazy" />}<h3>{p.title}</h3><p>{p.description}</p>{p.link.startsWith('/') && !p.link.startsWith('//') && <Link to={p.link} className="text-link">Explore offer <ArrowUpRight size={16} /></Link>}</article>)}</div></section>}
    <section className="why-section"><div className="shell why-layout"><div><div className="eyebrow">THE CHILL GADGETS EXPERIENCE</div><h2>Why choose<br />CHILL GADGETS?</h2><Link className="text-link" to="/about">Get to know us <ArrowUpRight size={16} /></Link></div>
      <div className="why-points"><article><BadgeCheck /><h3>Know what you’re buying.</h3><p>Check the configuration, condition and available product details before you order.</p></article><article><ShieldCheck /><h3>Order with confidence.</h3><p>Get an order reference, track your order and confirm delivery with the store.</p></article><article><ArrowDownRight /><h3>Find your fit.</h3><p>Compare devices side by side to choose what works for you.</p></article></div>
    </div></section>
    <section className="shell home-section"><div className="section-heading"><div><div className="eyebrow section-eyebrow">VERIFIED PURCHASES</div><h2>Customer reviews</h2></div></div>
      {reviews.length === 0 ? <p className="muted">Reviews from verified customers will appear here.</p> : <div className="promo-grid">{reviews.slice(0,3).map(review => <article className="review-card" key={review.id}><div className="stars" aria-label={review.rating + ' out of 5 stars'}>{Array.from({length:review.rating},(_,i) => <Star key={i} size={15} fill="currentColor" />)}</div><p>{review.body}</p><strong>{review.display_name}</strong><small>Verified purchase · {new Date(review.created_at).toLocaleDateString('en-NG')}</small></article>)}</div>}
    </section>
    <Newsletter />
  </>
}
