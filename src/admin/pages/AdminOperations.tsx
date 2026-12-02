import { useState,type FormEvent } from 'react'
import { useMutation,useQuery } from '@tanstack/react-query'
import { Link,useNavigate,useParams,useSearchParams } from 'react-router-dom'
import { Mail,MessageCircle,Phone,Plus } from 'lucide-react'
import { AdminDataError,AdminTitle,Pages,useAdminRefresh,formText } from '../components/AdminUI'
import { Dialog,Empty,ErrorMessage,Spinner } from '@/components/common/Feedback'
import { getAdminOrders,getCustomers,getInventory,getStockHistory,adjustStock,updateStatus,deleteOrder,deleteOrderCustomer,type AdminCustomer } from '@/services/admin'
import { getOrder } from '@/services/customer'
import { money,titleCase,whatsapp } from '@/lib/format'
import { statuses,type Order,type Status } from '@/types/store'
import Timeline from '@/components/checkout/Timeline'
import { OrderLines } from '@/components/checkout/OrderSummary'
import { OrderPhotos } from './StaffOrder'

function OrderTable({rows}:{rows:Order[]}) {
  return rows.length?<div className="table-wrap"><table><thead><tr><th>Reference</th><th>Customer</th><th>Status</th><th>Total</th><th>Date</th></tr></thead><tbody>{rows.map(o=><tr key={o.id}><td><Link to={'/admin/orders/'+o.id}>{o.reference}</Link></td><td>{o.customer_name}</td><td><span className="badge">{titleCase(o.status)}</span></td><td>{money(o.total,o.currency)}</td><td>{new Date(o.created_at).toLocaleDateString('en-NG')}</td></tr>)}</tbody></table></div>:<Empty title="No matching orders" />
}
export function AdminOrders() {
  const [search,setSearch]=useState('')
  const [status,setStatus]=useState('')
  const [date,setDate]=useState('')
  const [page,setPage]=useState(0)
  const filters={search,status,date,page}
  const q=useQuery({queryKey:['admin-orders',filters],queryFn:()=>getAdminOrders(filters)})
  return <><AdminTitle title="Orders"><Link className="button primary" to="/admin/orders/new"><Plus size={16} /> New order</Link></AdminTitle><section className="panel stack"><div className="form-grid">
    <label>Search<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} placeholder="Reference, customer, email or phone" /></label>
    <label>Status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(0)}}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{titleCase(s)}</option>)}</select></label>
    <label>Order date<input type="date" value={date} onChange={e=>{setDate(e.target.value);setPage(0)}} /></label></div>
    {q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:<OrderTable rows={q.data.rows} />}<Pages page={page} count={q.data?.count??0} setPage={setPage} /></section></>
}
export function AdminOrder() {
  const {id=''}=useParams()
  const navigate=useNavigate()
  const q=useQuery({queryKey:['admin-order',id],queryFn:()=>getOrder(id)})
  const refresh=useAdminRefresh()
  const update=useMutation({mutationFn:(status:Status)=>updateStatus(id,status),onSuccess:refresh})
  const remove=useMutation({mutationFn:()=>deleteOrder(id),onSuccess:()=>{navigate('/admin/orders',{replace:true});refresh()}})
  const [cancel,setCancel]=useState(false)
  const [deleting,setDeleting]=useState(false)
  if(q.isPending)return <Spinner />
  if(q.isError)return <ErrorMessage error={q.error} />
  if(!q.data)return <Empty title="Order unavailable" />
  const o=q.data
  const next=statuses[statuses.indexOf(o.status)+1]
  return <><AdminTitle title="Order details"><Link className="button subtle" to="/admin/orders">All orders</Link></AdminTitle><div className="admin-order-grid">
    <section className="panel order-summary"><h2>Order items</h2><p className="order-reference">{o.reference}</p><OrderLines order={o} /><p>Payment status: {titleCase(o.payment_status)}</p></section>
    <section className="panel stack"><h2>Delivery and contact</h2><strong>{o.customer_name}</strong><p>{o.address}, {o.city}, {o.state}</p>{o.instructions&&<p>{o.instructions}</p>}<a className="text-link" href={'tel:+'+o.phone}><Phone size={16} />{o.phone}</a><a className="text-link" href={'mailto:'+o.email}><Mail size={16} />{o.email}</a><a className="text-link" href={whatsapp(o.whatsapp,'Hello '+o.customer_name+', I am contacting you about CHILL GADGETS order '+o.reference+'.')} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Contact on WhatsApp</a></section>
    <section className="panel stack"><h2>Order timeline</h2><Timeline status={o.status} history={o.order_status_history} />
      {o.status!=='delivered'&&o.status!=='cancelled'&&<div className="inline-fields"><button className="button primary" onClick={()=>update.mutate(next)} disabled={update.isPending}>Mark {titleCase(next)}</button><button className="button danger" onClick={()=>setCancel(true)} disabled={update.isPending}>Cancel order</button></div>}
      {o.status==='cancelled'&&o.payment_status==='unpaid'&&<button className="button danger" onClick={()=>{remove.reset();setDeleting(true)}}>Delete order</button>}
      {update.isError&&<ErrorMessage error={update.error} />}
    </section>
    <OrderPhotos id={id} />
    {deleting&&<Dialog title="Delete order permanently?" close={()=>{if(!remove.isPending)setDeleting(false)}}><div className="stack"><p>{o.reference} and its tracking history will be permanently removed. Stock was already restored when the order was cancelled.</p><button className="button danger" disabled={remove.isPending} onClick={()=>remove.mutate()}>{remove.isPending?'Deleting…':'Delete order permanently'}</button>{remove.isError&&<ErrorMessage error={remove.error} />}</div></Dialog>}
    {cancel&&<Dialog title="Cancel order?" close={()=>setCancel(false)}><div className="stack"><p>Reserved items will return to stock.</p><button className="button danger" disabled={update.isPending} onClick={()=>update.mutate('cancelled',{onSuccess:()=>setCancel(false)})}>Confirm cancellation</button>{update.isError&&<ErrorMessage error={update.error} />}</div></Dialog>}
  </div></>
}
function CustomerOrders({customer}:{customer:AdminCustomer}) {
  const [page,setPage]=useState(0)
  const identity = customer.order_email ? { email: customer.order_email } : { user: customer.id }
  const q=useQuery({queryKey:['admin-orders','customer',identity,page],queryFn:()=>getAdminOrders({...identity,page})})
  return <>{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:<OrderTable rows={q.data.rows} />}<Pages page={page} count={q.data?.count??0} setPage={setPage} /></>
}
export function AdminCustomers() {
  const [page,setPage]=useState(0)
  const [selected,setSelected]=useState<AdminCustomer>()
  const [deleting,setDeleting]=useState(false)
  const q=useQuery({queryKey:['admin-customers',page],queryFn:()=>getCustomers(page)})
  const refresh=useAdminRefresh()
  const remove=useMutation({mutationFn:deleteOrderCustomer,onSuccess:()=>{setSelected(undefined);setDeleting(false);setPage(0);refresh()}})
  function close() {
    if(remove.isPending)return
    setSelected(undefined)
    setDeleting(false)
    remove.reset()
  }
  return <><AdminTitle title="Customers" /><section className="panel">
    {q.isPending ? <Spinner /> : q.isError ? <AdminDataError error={q.error} retry={() => void q.refetch()} feature="Customer history" />
      : !q.data.rows.length ? <Empty title="No customers yet" text="Customers appear here after placing an order." />
      : <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>{q.data.rows[0].order_email ? 'Last order' : 'Registered'}</th><th>Orders</th></tr></thead>
        <tbody>{q.data.rows.map(customer => <tr key={customer.id}>
          <td>{customer.full_name || '—'}</td><td>{customer.email}</td><td>{customer.phone || '—'}</td>
          <td>{new Date(customer.created_at).toLocaleDateString('en-NG')}</td>
          <td><button type="button" className="link-button" onClick={() => setSelected(customer)}>{customer.order_count} · View history</button></td>
        </tr>)}</tbody>
      </table></div>}
    <Pages page={page} count={q.data?.count ?? 0} setPage={setPage} />
  </section>{selected && <Dialog title={deleting?'Delete customer and orders?':'Orders for ' + (selected.full_name || selected.email)} close={close} className="admin-dialog">
    {deleting ? <div className="stack"><p>This removes {selected.email} from Customers by permanently deleting every order with that email. All orders must be cancelled and unpaid, with no payment records or photos. No login account is deleted.</p><div className="inline-fields"><button className="button subtle" disabled={remove.isPending} onClick={()=>{setDeleting(false);remove.reset()}}>Back to history</button><button className="button danger" disabled={remove.isPending||!selected.order_email} onClick={()=>{if(selected.order_email)remove.mutate(selected.order_email)}}>{remove.isPending?'Deleting…':'Delete customer and orders'}</button></div>{remove.isError&&<ErrorMessage error={remove.error} />}</div>
      : <div className="stack"><CustomerOrders key={selected.id} customer={selected} />{selected.order_email&&<button className="button danger" onClick={()=>setDeleting(true)}>Delete customer and orders</button>}</div>}
  </Dialog>}</>
}
function StockDialog({id,sku,close}:{id:string;sku:string;close:()=>void}) {
  const refresh=useAdminRefresh()
  const q=useQuery({queryKey:['stock-history',id],queryFn:()=>getStockHistory(id)})
  const mutation=useMutation({mutationFn:({delta,reason}:{delta:number;reason:string})=>adjustStock(id,delta,reason),onSuccess:refresh})
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,d=new FormData(form);mutation.mutate({delta:Number(formText(d,'delta')),reason:formText(d,'reason')},{onSuccess:()=>form.reset()})}
  return <Dialog title={'Stock for '+sku} close={close} className="admin-dialog"><form className="stack" onSubmit={submit}><div className="form-grid"><label>Change in units<input name="delta" type="number" required placeholder="2 or -2" /></label><label>Reason<input name="reason" required minLength={2} maxLength={240} /></label></div><button className="button primary" disabled={mutation.isPending}>Apply adjustment</button>{mutation.isError&&<ErrorMessage error={mutation.error} />}{mutation.isSuccess&&<p role="status">Stock adjusted.</p>}</form><h3>Inventory history</h3>{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:!q.data.length?<p>No stock movements recorded.</p>:<div className="table-wrap"><table><thead><tr><th>Change</th><th>Remaining</th><th>Reason</th><th>Recorded</th></tr></thead><tbody>{q.data.map(m=><tr key={m.id}><td>{m.change>0?'+':''}{m.change}</td><td>{m.stock_after}</td><td>{m.reason}</td><td>{new Date(m.created_at).toLocaleString('en-NG')}</td></tr>)}</tbody></table></div>}</Dialog>
}
export function AdminInventory() {
  const [params]=useSearchParams()
  const [search,setSearch]=useState(params.get('sku')??'')
  const [page,setPage]=useState(0)
  const [selected,setSelected]=useState<{id:string;sku:string}>()
  const q=useQuery({queryKey:['admin-inventory',search,page],queryFn:()=>getInventory(search,page)})
  return <><AdminTitle title="Inventory" /><section className="panel stack"><label>Find by SKU<input type="search" value={search} onChange={e=>{setSearch(e.target.value);setPage(0)}} /></label>{q.isPending?<Spinner />:q.isError?<ErrorMessage error={q.error} />:!q.data.rows.length?<Empty title="No inventory records" />:<div className="table-wrap"><table><thead><tr><th>SKU</th><th>Product</th><th>Available</th><th>Status</th><th>Stock</th></tr></thead><tbody>{q.data.rows.map(v=><tr key={v.id}><td>{v.sku}</td><td>{v.products.name}</td><td>{v.stock}</td><td><span className={`badge ${v.stock<=v.low_stock_at?'sale':''}`}>{v.stock===0?'Out of stock':v.stock<=v.low_stock_at?'Low stock':'In stock'}</span></td><td><button className="button subtle" onClick={()=>setSelected(v)}>Adjust / history</button></td></tr>)}</tbody></table></div>}<Pages page={page} count={q.data?.count??0} setPage={setPage} /></section>{selected&&<StockDialog {...selected} close={()=>setSelected(undefined)} />}</>
}
