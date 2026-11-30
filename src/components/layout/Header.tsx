import { useEffect, useState, type FormEvent } from 'react'
import { ArrowRight, Heart, Menu, Search, ShoppingBag, UserRound, Zap } from 'lucide-react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '@/hooks/useStore'
import { useCatalogue, useSettings } from '@/hooks/useCatalogue'
import { Dialog, ErrorMessage } from '@/components/common/Feedback'
import { Image } from '@/components/common/Image'

export const nav = [['Home','/'],['Shop','/shop'],['Phones','/shop/phones'],['Laptops','/shop/laptops'],['Accessories','/shop/accessories'],['Deals','/deals'],['About','/about'],['Contact','/contact']]

export function Brand({ onClick }: { onClick?: () => void }) {
  const settings = useSettings().data
  return <Link className="brand" to="/" onClick={onClick} aria-label="Chill Gadgets home">
    {settings?.logo_url ? <img src={settings.logo_url} alt="" width="36" height="36" /> : <span className="brand-mark"><Zap size={21} fill="currentColor" strokeWidth={2.3} /></span>}
    <span>{settings?.store_name ?? 'CHILL GADGETS'}</span>
  </Link>
}

function SearchDialog({ close }: { close: () => void }) {
  const [value, setValue] = useState('')
  const [keyword, setKeyword] = useState('')
  const navigate = useNavigate()
  useEffect(() => { const timeout = setTimeout(() => setKeyword(value.trim()), 225); return () => clearTimeout(timeout) },[value])
  const products = useCatalogue({ q: keyword, limit: 5 }, keyword.length > 1)
  const search = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    close()
    navigate('/shop?q=' + encodeURIComponent(value.trim()))
  }
  return <Dialog title="Search the store" close={close}>
    <form className="search-form" onSubmit={search}><input autoFocus aria-label="Search products" placeholder="Product, brand, specification or SKU" value={value} onChange={e => setValue(e.target.value)} maxLength={120} /><button className="button primary" aria-label="Search"><Search size={18} /></button></form>
    {keyword.length > 1 && <div className="search-results">
      {products.isFetching && <p>Searching products…</p>}
      {products.isError && <ErrorMessage error={products.error} />}
      {products.data?.items.map(product => <Link key={product.id} className="search-result" to={'/product/' + product.slug} onClick={close}><Image src={product.cover_url ?? undefined} alt="" /><span><strong>{product.name}</strong><small>{product.brands.name}</small></span><ArrowRight size={16} /></Link>)}
      {products.isSuccess && !products.data.items.length && <p>No products match “{keyword}”.</p>}
    </div>}
  </Dialog>
}

export default function Header() {
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const { cart } = useStore()
  const count = cart.reduce((sum, line) => sum + (line.saved ? 0 : line.quantity), 0)
  const { pathname } = useLocation()
  useEffect(() => { setDrawer(false); setSearch(false) }, [pathname])
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <div className="shell navigation">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">{nav.map(([label,to]) => <NavLink key={to} to={to} end>{label}</NavLink>)}</nav>
        <div className="nav-actions">
          <button type="button" className="icon-button" aria-label="Search store" onClick={() => setSearch(true)}><Search /></button>
          <Link className="icon-button nav-wish" aria-label="Wishlist" to="/account/wishlist"><Heart /></Link>
          <Link className="icon-button nav-user" aria-label="Account" to="/account"><UserRound /></Link>
          <Link className="icon-button nav-bag" aria-label={`Shopping bag, ${count} items`} to="/cart"><ShoppingBag /><span>{count}</span></Link>
          <button type="button" className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setDrawer(true)}><Menu /></button>
        </div>
      </div>
    </header>
    {search && <SearchDialog close={() => setSearch(false)} />}
    {drawer && <Dialog title="Menu" close={() => setDrawer(false)} className="nav-drawer">
      <nav aria-label="Mobile navigation">{[...nav,['Wishlist','/account/wishlist'],['Account','/account']].map(([label,to]) => <NavLink onClick={() => setDrawer(false)} key={to} to={to} end>{label}<ArrowRight size={17} /></NavLink>)}</nav>
    </Dialog>}
  </>
}
