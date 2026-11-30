import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, LogOut, Trash2 } from 'lucide-react'
import { Link, NavLink, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import Seo from '@/components/common/Seo'
import { Empty, ErrorMessage, Spinner } from '@/components/common/Feedback'
import { useAuth,useAdmin } from '@/hooks/useAuth'
import { useStore } from '@/hooks/useStore'
import { getAddresses,getOrder,getOrders,getProfile,addAddress,removeAddress,updateProfile } from '@/services/customer'
import { getProductsById } from '@/services/store'
import { changePassword, logout } from '@/services/auth'
import ProductCard from '@/components/products/ProductCard'
import Timeline from '@/components/checkout/Timeline'
import { OrderLines } from '@/components/checkout/OrderSummary'
import { money,titleCase } from '@/lib/format'
import type { Address } from '@/types/store'

export function AccountLayout() {
  const {user,loading}=useAuth()
  const {allowed}=useAdmin()
  const {pathname}=useLocation()
  const signout=useMutation({mutationFn:logout})
  if(loading) return <div className="shell page"><Spinner /></div>
  if(!user) return <Navigate to="/login" state={{from:pathname}} replace />
  const routes=[['Overview','/account'],['My orders','/account/orders'],['Wishlist','/account/wishlist'],['Profile','/account/profile'],['Addresses','/account/addresses'],['Security','/account/security']]
  return <div className="shell page"><Seo title="My account" privatePage /><div className="page-intro"><h1>Your account<span>.</span></h1></div><div className="account-layout">
    <nav aria-label="Account navigation" className="panel account-nav">{routes.map(([name,to])=><NavLink key={to} to={to} end={to!=='/account/orders'}>{name}</NavLink>)}{allowed&&<Link to="/admin">Administration <ArrowUpRight size={14} /></Link>}
      <button className="link-button" type="button" onClick={()=>signout.mutate()} disabled={signout.isPending}><LogOut size={15} />Log out</button>{signout.isError&&<ErrorMessage error={signout.error} />}</nav><Outlet />
  </div></div>
}
export function AccountHome() {
  const id=useAuth().user!.id
  const q=useQuery({queryKey:['profile',id],queryFn:()=>getProfile(id)})
  return <section className="panel stack"><h2>Welcome{q.data?.full_name?', '+q.data.full_name:''}.</h2><p>View your orders, update your details and revisit devices you’ve saved.</p><Link className="text-link" to="/account/orders">My orders <ArrowUpRight size={16} /></Link><Link className="text-link" to="/track-order">Track a guest order <ArrowUpRight size={16} /></Link></section>
}
export function AccountOrders() {
  const user=useAuth().user!.id
  const q=useQuery({queryKey:['orders',user],queryFn:()=>getOrders(user)})
  return <section className="panel"><h2>My orders</h2>{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:q.data.length?<div className="table-wrap"><table><thead><tr><th>Reference</th><th>Status</th><th>Total</th><th>Date</th></tr></thead><tbody>{q.data.map(order=><tr key={order.id}><td><Link to={'/account/orders/'+order.id}>{order.reference}</Link></td><td>{titleCase(order.status)}</td><td>{money(order.total,order.currency)}</td><td>{new Date(order.created_at).toLocaleDateString('en-NG')}</td></tr>)}</tbody></table></div>:<Empty title="No orders yet"><Link to="/shop" className="button primary">Explore the store</Link></Empty>}</section>
}
export function AccountOrder() {
  const user=useAuth().user!.id
  const {id=''}=useParams()
  const q=useQuery({queryKey:['orders',user,id],queryFn:()=>getOrder(id,user)})
  if(q.isPending) return <Spinner />
  if(q.isError) return <ErrorMessage error={q.error} />
  if(!q.data) return <Empty title="Order unavailable" />
  return <div className="stack"><section className="panel order-summary"><h2>Order details</h2><p className="order-reference">{q.data.reference}</p><OrderLines order={q.data} /><p>Payment status: {titleCase(q.data.payment_status)}</p></section><section className="panel"><h2>Order timeline</h2><Timeline status={q.data.status} history={q.data.order_status_history} /></section></div>
}
export function Wishlist({ standalone=false }: {standalone?:boolean}) {
  const {wishlist,busy,toggleWish}=useStore()
  const q=useQuery({queryKey:['wishlist-products',wishlist],queryFn:()=>getProductsById(wishlist),enabled:wishlist.length>0})
  return <section className={standalone?'shell page':'panel'}>{standalone?<><Seo title="Wishlist" privatePage /><div className="page-intro"><h1>Wishlist<span>.</span></h1></div></>:<h2>Wishlist</h2>}
    {busy || wishlist.length>0 && q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:!wishlist.length?<Empty title="Your wishlist is empty"><Link to="/shop" className="button primary">Explore the store</Link></Empty>:<>
      {wishlist.filter(id=>!q.data?.some(p=>p.id===id)).map(id=><button key={id} className="button subtle" onClick={()=>toggleWish(id)}>Remove unavailable product</button>)}
      <div className="product-grid">{q.data?.map(product=><ProductCard key={product.id} product={product} />)}</div>
    </>}
  </section>
}
export function AccountProfile() {
  const id=useAuth().user!.id
  const client=useQueryClient()
  const q=useQuery({queryKey:['profile',id],queryFn:()=>getProfile(id)})
  const save=useMutation({mutationFn:({name,phone}:{name:string;phone:string})=>updateProfile(id,name,phone),onSuccess:()=>void client.invalidateQueries({queryKey:['profile',id]})})
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const v=new FormData(e.currentTarget);save.mutate({name:String(v.get('name')).trim(),phone:String(v.get('phone')).trim()})}
  return <section className="panel stack"><h2>Profile</h2>{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:<form className="stack" onSubmit={submit}><label>Full name<input name="name" defaultValue={q.data.full_name} required maxLength={120} /></label><label>Email<input type="email" value={q.data.email} disabled /></label><label>Phone<input name="phone" type="tel" defaultValue={q.data.phone} maxLength={32} /></label><button className="button primary" disabled={save.isPending}>Save profile</button>{save.isSuccess&&<p role="status">Profile saved.</p>}{save.isError&&<ErrorMessage error={save.error} />}</form>}</section>
}
export function AccountAddresses() {
  const client=useQueryClient(),user=useAuth().user!.id
  const q=useQuery({queryKey:['addresses',user],queryFn:getAddresses})
  const changed=()=>void client.invalidateQueries({queryKey:['addresses',user]})
  const add=useMutation({mutationFn:addAddress,onSuccess:changed})
  const remove=useMutation({mutationFn:removeAddress,onSuccess:changed})
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;const data=Object.fromEntries(new FormData(form)) as Omit<Address,'id'|'user_id'>;add.mutate(data,{onSuccess:()=>form.reset()})}
  return <section className="panel stack"><h2>Delivery addresses</h2>{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:q.data.map(a=><div className="address-row" key={a.id}><span><strong>{a.label}</strong><small>{a.address}, {a.city}, {a.state}</small></span><button className="icon-button" aria-label={'Remove '+a.label} disabled={remove.isPending} onClick={()=>remove.mutate(a.id)}><Trash2 size={17} /></button></div>)}
    <form onSubmit={submit} className="stack"><div className="form-grid">{[['label','Address label'],['state','State'],['city','City'],['address','Street address']].map(([name,label])=><label key={name}>{label}<input name={name} required maxLength={name==='address'?500:100} /></label>)}</div><button className="button primary" disabled={add.isPending}>Add address</button></form>{(add.isError||remove.isError)&&<ErrorMessage error={add.error??remove.error} />}
  </section>
}
export function AccountSecurity() {
  const [problem,setProblem]=useState('')
  const change=useMutation({mutationFn:changePassword})
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setProblem('');change.reset();const form=e.currentTarget;const values=new FormData(form);const password=String(values.get('password'));if(password!==values.get('confirm')){setProblem('Passwords do not match.');return}change.mutate(password,{onSuccess:()=>form.reset()})}
  return <section className="panel stack"><h2>Account security</h2><form className="stack" onSubmit={submit}><label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label><label>Confirm password<input name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label><button className="button primary" disabled={change.isPending}>Update password</button>{problem&&<p role="alert">{problem}</p>}{change.isError&&<ErrorMessage error={change.error} />}{change.isSuccess&&<p role="status">Password updated.</p>}</form></section>
}
