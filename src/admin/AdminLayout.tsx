import { useEffect, useRef, useState } from 'react'
import { LayoutDashboard, Boxes, Package, ShoppingBag, Tags, Truck, Users, Star, BadgePercent, CircleHelp, Settings, ArrowUpRight, Inbox, Mail, Menu } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useAuth, useAdmin } from '@/hooks/useAuth'
import { Dialog, ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import { Brand } from '@/components/layout/Header'
import { StoreSetupError } from '@/services/store'
import { logout } from '@/services/auth'

const links=[
 ['','Overview',LayoutDashboard],['products','Products',Package],['categories','Categories',Boxes],['brands','Brands',Tags],['orders','Orders',ShoppingBag],
 ['customers','Customers',Users],['inventory','Inventory',Boxes],['reviews','Reviews',Star],['promotions','Promotions',BadgePercent],
 ['delivery','Delivery',Truck],['faqs','FAQs',CircleHelp],['messages','Messages',Inbox],['subscribers','Subscribers',Mail],['settings','Settings',Settings],
] as const

function AdminNavigation({ close }: { close?: () => void }) {
  return <nav className="admin-navigation" aria-label="Admin navigation">
    {links.map(([slug, label, Icon]) => <NavLink key={slug} to={'/admin' + (slug ? '/' + slug : '')} end={!slug} onClick={close}>
      <Icon size={17} aria-hidden="true" />{label}
    </NavLink>)}
  </nav>
}

export default function AdminLayout() {
  const {user,recovery}=useAuth()
  const {allowed,loading,error,retry}=useAdmin()
  const {pathname}=useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const signOut = useMutation({ mutationFn: logout })
  useEffect(() => { setMenuOpen(false) }, [pathname, allowed])
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 900px)')
    function handleResize() { if (desktop.matches) setMenuOpen(false) }
    desktop.addEventListener('change', handleResize)
    return () => desktop.removeEventListener('change', handleResize)
  }, [])
  const signOutButton = <button className="button subtle" type="button" disabled={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</button>
  if(loading) return <div className="shell page"><Spinner label="Checking access" /></div>
  if(!user) return <Navigate to="/login" state={{from:pathname}} replace />
  if(recovery) return <Navigate to="/reset-password" replace />
  if (error instanceof StoreSetupError) {
    const project = new URL(import.meta.env.VITE_SUPABASE_URL).hostname.match(/^([a-z0-9]+)\.supabase\.co$/)?.[1]
    return <main className="shell page admin-setup">
      <Seo title="Store database setup" privatePage />
      <Brand />
      <section className="panel" aria-labelledby="admin-setup-heading">
        <h1 id="admin-setup-heading">Store database setup required.</h1>
        <p>You’re signed in to Chill Gadgets. A Supabase project administrator needs to apply the store migrations before this dashboard can check your admin access.</p>
        <div className="inline-fields">
          {project && <a className="button primary" href={`https://supabase.com/dashboard/project/${project}`} target="_blank" rel="noopener noreferrer">Open Supabase project <ArrowUpRight size={16} /></a>}
          <button className="button subtle" type="button" onClick={() => void retry()}>Check again</button>
          {signOutButton}
        </div>
        {signOut.isError && <ErrorMessage error={signOut.error} />}
      </section>
    </main>
  }
  if(error || !allowed) return <main className="shell page admin-setup"><Seo title="Administrator access" privatePage /><section className="panel">
    <h1>Administrator access required.</h1>
    {error ? <ErrorMessage error={error} retry={() => void retry()} />
      : <p>{user.email ? <>You’re signed in as <strong>{user.email}</strong>. </> : null}This account needs an admin role to open the store dashboard.</p>}
    <div className="inline-fields">
      {!error && <button className="button primary" type="button" onClick={() => void retry()}>Check access again</button>}
      {signOutButton}<Link className="button subtle" to="/">View storefront</Link>
    </div>
    {signOut.isError && <ErrorMessage error={signOut.error} />}
  </section></main>
  const sidebarActions = <div className="admin-sidebar-actions">
    <Link to="/" className="admin-store-link">View storefront <ArrowUpRight size={15} /></Link>
    {signOutButton}{signOut.isError && <ErrorMessage error={signOut.error} />}
  </div>
  return <div className="admin-layout">
    <Seo title="Administration" privatePage />
    <aside className="admin-sidebar"><Brand /><p>Store administration</p><AdminNavigation />{sidebarActions}</aside>
    <header className="admin-mobile-header">
      <Brand />
      <button ref={menuButton} className="icon-button" type="button" aria-label="Open admin menu" aria-haspopup="dialog" aria-expanded={menuOpen}
        onClick={() => setMenuOpen(true)}><Menu size={20} /></button>
    </header>
    {menuOpen && <Dialog title="Store administration" className="admin-drawer" close={() => {
      setMenuOpen(false)
      requestAnimationFrame(() => menuButton.current?.focus({ preventScroll: true }))
    }}>
      <AdminNavigation close={() => setMenuOpen(false)} />{sidebarActions}
    </Dialog>}
    <main className="admin-main" id="main-content"><Outlet /></main>
  </div>
}
