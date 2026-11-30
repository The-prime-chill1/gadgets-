import { LayoutDashboard, Boxes, Package, ShoppingBag, Tags, Truck, Users, Star, BadgePercent, CircleHelp, Settings, ArrowUpRight, Inbox, Mail } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth, useAdmin } from '@/hooks/useAuth'
import { ErrorMessage, Spinner } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import { Brand } from '@/components/layout/Header'

const links=[
 ['','Overview',LayoutDashboard],['products','Products',Package],['categories','Categories',Boxes],['brands','Brands',Tags],['orders','Orders',ShoppingBag],
 ['customers','Customers',Users],['inventory','Inventory',Boxes],['reviews','Reviews',Star],['promotions','Promotions',BadgePercent],
 ['delivery','Delivery',Truck],['faqs','FAQs',CircleHelp],['messages','Messages',Inbox],['subscribers','Subscribers',Mail],['settings','Settings',Settings],
] as const
export default function AdminLayout() {
  const {user}=useAuth()
  const {allowed,loading,error}=useAdmin()
  const {pathname}=useLocation()
  if(loading) return <div className="shell page"><Spinner label="Checking access" /></div>
  if(!user) return <Navigate to="/login" state={{from:pathname}} replace />
  if(error) return <div className="shell page"><ErrorMessage error={error} /><Link to="/account">Back to account</Link></div>
  if(!allowed) return <div className="shell page"><h1>Administrator access required</h1><Link className="button primary" to="/account">Back to account</Link></div>
  return <div className="admin-layout"><Seo title="Administration" privatePage /><aside className="admin-sidebar"><Brand /><p>Store administration</p><nav aria-label="Admin navigation">{links.map(([slug,label,Icon])=><NavLink key={slug} to={'/admin'+(slug?'/'+slug:'')} end={!slug}><Icon size={17} />{label}</NavLink>)}</nav><Link to="/" className="admin-store-link">View storefront <ArrowUpRight size={15} /></Link></aside><main className="admin-main" id="main-content"><Outlet /></main></div>
}
