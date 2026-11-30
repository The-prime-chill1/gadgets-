import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CircleHelp, Heart, House, Info, Mail, Menu, PackageSearch, Search, ShoppingBag, Store, Zap } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useStore } from '@/hooks/useStore'
import { useSettings } from '@/hooks/useCatalogue'
import { Dialog } from '@/components/common/Feedback'

export const nav = [
  ['Home', '/', House],
  ['Shop', '/shop', Store],
  ['About', '/about', Info],
  ['Contact', '/contact', Mail],
] as const

const searchPath = '/shop#catalogue-search'

export function Brand() {
  const settings = useSettings().data
  return <Link className="brand" to="/" aria-label="Chill Gadgets home">
    {settings?.logo_url
      ? <img src={settings.logo_url} alt="" width="34" height="34" />
      : <span className="brand-mark" aria-hidden="true"><Zap size={18} fill="currentColor" /></span>}
    <span>{settings?.store_name ?? 'CHILL GADGETS'}</span>
  </Link>
}

export default function Header() {
  const [drawer, setDrawer] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const { cart } = useStore()
  const { key } = useLocation()
  const count = cart.reduce((sum, line) => sum + (line.saved ? 0 : line.quantity), 0)
  const close = () => setDrawer(false)
  const dismiss = () => {
    close()
    requestAnimationFrame(() => menuButton.current?.focus({ preventScroll: true }))
  }

  useEffect(() => { setDrawer(false) }, [key])
  useEffect(() => {
    const desktop = window.matchMedia('(width >= 760px)')
    function onResize(event: MediaQueryListEvent) {
      if (event.matches) setDrawer(false)
    }
    desktop.addEventListener('change', onResize)
    return () => desktop.removeEventListener('change', onResize)
  }, [])

  return <>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header">
      <div className="shell navigation">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map(([label, to]) => <NavLink key={to} to={to} end={to !== '/shop'}>{label}</NavLink>)}
        </nav>
        <div className="nav-actions">
          <Link className="icon-button nav-search" aria-label="Search in Shop" to={searchPath}><Search /></Link>
          <Link className="icon-button nav-wish" aria-label="Wishlist" to="/wishlist"><Heart /></Link>
          <Link className="icon-button nav-bag" aria-label={`Shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`} to="/cart">
            <ShoppingBag />{count > 0 && <span aria-hidden="true">{count > 99 ? '99+' : count}</span>}
          </Link>
          <button ref={menuButton} type="button" className="icon-button mobile-menu" aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu /></button>
        </div>
      </div>
    </header>
    {drawer && <Dialog title="Menu" close={dismiss} className="mobile-navigation">
      <Link className="drawer-search" to={searchPath} onClick={close}><Search size={18} /> Search the shop</Link>
      <nav aria-label="Mobile navigation">
        {nav.map(([label, to, Icon]) => <NavLink key={to} to={to} end={to !== '/shop'} onClick={close}>
          <Icon size={19} aria-hidden="true" /><span>{label}</span><ArrowRight size={16} aria-hidden="true" />
        </NavLink>)}
      </nav>
      <div className="drawer-shortcuts">
        <Link to="/wishlist" onClick={close}><Heart size={17} /> Wishlist</Link>
        <Link to="/track-order" onClick={close}><PackageSearch size={17} /> Track order</Link>
        <Link to="/faq" onClick={close}><CircleHelp size={17} /> Help &amp; FAQ</Link>
      </div>
    </Dialog>}
  </>
}
