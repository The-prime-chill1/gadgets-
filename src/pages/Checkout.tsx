import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { useBag } from '@/hooks/useBag'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useCatalogue'
import { getDeliveryZones, placeOrder, quoteCoupon, quoteDelivery, type CheckoutDetails } from '@/services/store'
import { conditionLabel, phoneDigits } from '@/lib/format'
import { requestForCheckout, saveCheckoutReceipt } from '@/lib/checkoutSession'
import { Empty, ErrorMessage, Spinner } from '@/components/common/Feedback'
import { OrderLines } from '@/components/checkout/OrderSummary'
import CheckoutGreeting from '@/components/checkout/CheckoutGreeting'
import Seo from '@/components/common/Seo'

const phone = z.string().trim().refine(value => /^[1-9][0-9]{9,14}$/.test(phoneDigits(value)),'Enter a valid phone number.')
const details = z.object({
  name:z.string().trim().min(2).max(120),email:z.email().max(254),phone,
  whatsapp:z.union([z.literal(''),phone]),state:z.string().trim().min(2).max(100),city:z.string().trim().min(2).max(100),
  address:z.string().trim().min(6).max(500),instructions:z.string().trim().max(1000),
})
const nigeria = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara']
export default function Checkout() {
  const bag = useBag()
  const navigate=useNavigate()
  const client=useQueryClient()
  const {user}=useAuth()
  const configured=useSettings().data
  const zones=useQuery({queryKey:['delivery-zones'],queryFn:getDeliveryZones}).data??[]
  const form=useForm<CheckoutDetails>({resolver:zodResolver(details),defaultValues:{name:'',email:'',phone:'',whatsapp:'',state:'',city:'',address:'',instructions:''}})
  const state=form.watch('state').trim(), city=form.watch('city').trim()
  const quote=useQuery({queryKey:['delivery-quote',state,city],queryFn:()=>quoteDelivery(state,city),enabled:state.length>1,staleTime:60_000})
  const [coupon,setCoupon]=useState('')
  const [code,setCode]=useState('')
  const discount=useQuery({queryKey:['coupon-quote',code],queryFn:()=>quoteCoupon(code),enabled:Boolean(code)})
  const [problem,setProblem]=useState<Error>()
  const fee=quote.data?.fee??null
  const discountAmount=Math.floor(bag.subtotal*(discount.data??0)/100)
  const display={order_items:bag.active.flatMap(({line,variant,product})=>variant&&product?[{id:line.variant_id,variant_id:variant.id,quantity:line.quantity,unit_price:variant.price,sku:variant.sku,name:product.name,options:{...variant.options,condition:conditionLabel(variant.condition)},image_url:variant.image_url??product.cover_url}]:[]),
    subtotal:bag.subtotal,discount:discountAmount,delivery_fee:fee,total:bag.subtotal-discountAmount+(fee??0),currency:configured?.currency??'NGN'}
  const place=form.handleSubmit(async fields => {
    if (bag.invalid || !bag.active.length) return
    setProblem(undefined)
    const lines=bag.active.map(({line})=>({variant_id:line.variant_id,quantity:line.quantity}))
    try {
      const request=await requestForCheckout(JSON.stringify({fields,lines,code,user:user?.id??null}))
      const order=await placeOrder(request,fields,lines,code)
      saveCheckoutReceipt(order)
      for (const line of lines) bag.setLine(line.variant_id,0)
      void client.invalidateQueries({queryKey:['catalogue']})
      navigate('/order-success',{replace:true})
    } catch (e) { setProblem(e as Error) }
  })
  return <div className="shell page"><Seo title="Checkout" privatePage /><div className="breadcrumb"><Link to="/cart">Shopping bag</Link> / Checkout</div><CheckoutGreeting />
    {bag.cart.length>0 && bag.query.isPending ? <Spinner /> : bag.query.isError ? <ErrorMessage error={bag.query.error} retry={()=>void bag.query.refetch()} />
      : bag.invalid ? <Empty title="Your bag needs attention" text="Review item availability and quantities before checking out."><Link className="button primary" to="/cart">Review bag</Link></Empty>
      : !bag.active.length ? <Empty title="Your bag is empty"><Link className="button primary" to={bag.cart.length ? '/cart' : '/shop'}>{bag.cart.length ? 'View saved items' : 'Shop gadgets'}</Link></Empty> :
      <div className="order-grid"><form className="panel stack" id="checkout-form" onSubmit={place}>
        <h2>Delivery details</h2>
        <div className="form-grid">{([
          ['name','Full name','name','text'],['email','Email','email','email'],['phone','Phone number','tel','tel'],['whatsapp','WhatsApp number (optional)','off','tel'],
          ['state','State','address-level1','text'],['city','City','address-level2','text'],
        ] as const).map(([key,label,autoComplete,type])=><label key={key}>{label}<input {...form.register(key)} autoComplete={autoComplete} type={type} list={key==='state'?'nigeria-states':key==='city'?'delivery-cities':undefined} aria-invalid={Boolean(form.formState.errors[key])} />{form.formState.errors[key] && <span className="field-error">{form.formState.errors[key]?.message}</span>}</label>)}</div>
        <datalist id="nigeria-states">{[...new Set([...nigeria,...zones.map(z=>z.state)])].map(s=><option key={s} value={s} />)}</datalist><datalist id="delivery-cities">{zones.filter(z=>z.city && z.state.toLowerCase()===state.toLowerCase()).map(z=><option key={z.id} value={z.city} />)}</datalist>
        <label>Delivery address<textarea {...form.register('address')} autoComplete="street-address" rows={3} />{form.formState.errors.address && <span className="field-error">{form.formState.errors.address.message}</span>}</label>
        <label>Additional instructions (optional)<textarea {...form.register('instructions')} rows={3} />{form.formState.errors.instructions && <span className="field-error">{form.formState.errors.instructions.message}</span>}</label>
        {problem && <ErrorMessage error={problem} />}
      </form><aside className="panel order-summary"><h2>Your order</h2><OrderLines order={display} />
        <div className="coupon"><label>Coupon<input value={coupon} onChange={e=>{setCoupon(e.target.value);setCode('')}} maxLength={32} /></label><button className="button subtle" type="button" onClick={()=>setCode(coupon.trim())} disabled={!coupon.trim()}>Apply</button></div>
        {discount.isSuccess && discount.data===null && <small>This coupon is unavailable.</small>}{discount.isError && <ErrorMessage error={discount.error} />}
        <small>{quote.isFetching?'Checking delivery…':quote.isError?'Delivery will be checked when you submit.':fee===null?'The store will confirm delivery arrangements.':quote.data?.zone}</small>
        <button form="checkout-form" className="button primary" disabled={form.formState.isSubmitting || discount.isFetching || Boolean(code && !discount.data)}>{form.formState.isSubmitting?'PLACING ORDER…':'PLACE ORDER'} <ArrowRight size={17} /></button><p className="secure-note"><ShieldCheck size={16} /> Confirm payment and delivery with the store after ordering.</p>
        <Link className="text-link" to="/privacy-policy">How we use your order details</Link>
      </aside></div>}
  </div>
}
