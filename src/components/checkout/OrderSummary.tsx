import { Image } from '@/components/common/Image'
import { money, summary } from '@/lib/format'
import type { Order } from '@/types/store'

export function OrderLines({ order }: {order: Pick<Order,'order_items'|'currency'|'subtotal'|'total'|'discount'|'delivery_fee'> }) {
  return <><ul className="order-lines">{order.order_items.map(item=><li key={item.id}><Image src={item.image_url ?? undefined} alt="" />
      <span><strong>{item.name}</strong><small>{summary(item.options)}</small><small>Qty {item.quantity} · {money(item.unit_price,order.currency)} each</small></span><strong>{money(item.unit_price*item.quantity,order.currency)}</strong></li>)}</ul>
    <div><span>Subtotal</span><strong>{money(order.subtotal,order.currency)}</strong></div>
    {order.discount>0 && <div><span>Discount</span><strong>−{money(order.discount,order.currency)}</strong></div>}
    <div><span>Delivery</span><strong>{order.delivery_fee===null?'To be arranged':money(order.delivery_fee,order.currency)}</strong></div>
    <div className="summary-total"><span>{order.delivery_fee===null?'Total before delivery':'Total'}</span><strong>{money(order.total,order.currency)}</strong></div>
  </>
}
