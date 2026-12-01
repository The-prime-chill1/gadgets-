import { useState, type FormEvent } from 'react'
import { Check, MessageCircle } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { OrderLines } from '@/components/checkout/OrderSummary'
import Timeline from '@/components/checkout/Timeline'
import { Empty, ErrorMessage } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'
import { useSettings } from '@/hooks/useCatalogue'
import { money, summary, whatsapp } from '@/lib/format'
import { readCheckoutReceipt } from '@/lib/checkoutSession'
import { trackOrder } from '@/services/store'
import type { Order } from '@/types/store'

function message(order: Order) {
  const items=order.order_items.map(i=>[i.name,summary(i.options),'Quantity: '+i.quantity].filter(Boolean).join('\n')).join('\n\n')
  return ['Hello CHILL GADGETS,','I have just placed an order.','Order reference: '+order.reference,'Customer: '+order.customer_name,items,
    (order.delivery_fee===null?'Total before delivery: ':'Total: ')+money(order.total,order.currency),
    'Delivery: '+[order.address,order.city,order.state].join(', '),
    ...(order.instructions ? ['Delivery instructions: '+order.instructions] : []),
    'Please confirm my order and delivery details.'].join('\n\n')
}
export function OrderSuccess() {
  const settings=useSettings().data
  const order=readCheckoutReceipt()
  const firstName = order?.customer_name.trim().split(/\s+/)[0]
  return <div className="shell page"><Seo title="Order received" privatePage />
    {!order ? <><div className="page-intro"><h1>Order confirmation<span>.</span></h1></div><Empty title="No recent order in this session"><Link className="button primary" to="/track-order">Track an order</Link></Empty></> :
    <div className="confirmation"><span className="success-mark"><Check size={26} /></span><h1>{firstName ? `Thank you, ${firstName}!` : 'Thank you for your order!'}</h1><p>We’ve received your order. Keep this reference to track it.</p><strong className="order-reference">{order.reference}</strong>
      <div className="panel order-summary"><OrderLines order={order} /></div>
      {settings?.whatsapp ? <a className="button primary" href={whatsapp(settings.whatsapp,message(order))} target="_blank" rel="noreferrer"><MessageCircle size={18} /> CONTINUE ON WHATSAPP</a> : <Link className="button primary" to="/contact">Contact the store</Link>}
      <Link className="text-link" to={'/track-order?reference='+encodeURIComponent(order.reference)}>Track your order</Link>
    </div>}
  </div>
}
export function TrackOrder() {
  const [params] = useSearchParams()
  const reference = params.get('reference')?.slice(0, 55) ?? ''
  return <TrackingForm key={reference} initialReference={reference} />
}

function TrackingForm({ initialReference }: { initialReference: string }) {
  const [reference,setReference]=useState(initialReference)
  const [phone,setPhone]=useState('')
  const mutation=useMutation({mutationFn:()=>trackOrder(reference.trim(),phone.trim())})
  const submit=(event:FormEvent)=>{event.preventDefault();mutation.mutate()}
  return <div className="shell page"><Seo title="Track order" /><div className="page-intro"><h1>Track your order<span>.</span></h1><p>Use the order reference and phone number you entered at checkout.</p></div>
    <div className="order-grid"><form className="panel stack" onSubmit={submit}><label>Order reference<input required maxLength={55} value={reference} onChange={e=>{setReference(e.target.value);mutation.reset()}} placeholder="CG-…" /></label><label>Phone number<input required type="tel" autoComplete="tel" value={phone} onChange={e=>{setPhone(e.target.value);mutation.reset()}} maxLength={30} /></label><button className="button primary" disabled={mutation.isPending}>{mutation.isPending?'Looking up your order…':'Track order'}</button>
      {mutation.isError&&<ErrorMessage error={mutation.error} />}{mutation.isSuccess&&!mutation.data&&<p role="status">We couldn’t find an order with those details.</p>}</form>
      {mutation.data&&<section className="panel"><h2>Order timeline</h2><p className="order-reference">{mutation.data.reference}</p><Timeline status={mutation.data.status} history={mutation.data.order_status_history??[]} /></section>}
      {!mutation.data&&<aside className="panel support-aside"><h2>Need help finding your order?</h2><p>Check your order confirmation for the reference. If you still need help, contact the store.</p><Link className="text-link" to="/contact">Contact the store</Link></aside>}
    </div>
  </div>
}
