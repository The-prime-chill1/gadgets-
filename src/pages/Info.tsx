import { useState, type FormEvent } from 'react'
import { Link, useMatch } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { useSettings } from '@/hooks/useCatalogue'
import { getFAQs, sendContact } from '@/services/store'
import { whatsapp } from '@/lib/format'
import { ErrorMessage } from '@/components/common/Feedback'
import Seo from '@/components/common/Seo'

export function About() {
  return <div className="shell page"><Seo title="About" /><div className="about-layout"><div className="page-intro"><div className="eyebrow section-eyebrow">ABOUT CHILL GADGETS</div><h1>Premium gadgets.<br />Trusted deals<span>.</span></h1><p>CHILL GADGETS is a Nigerian electronics retailer for smartphones, laptops, tablets, wearables and everyday accessories.</p><Link className="button primary" to="/shop">EXPLORE THE STORE <ArrowUpRight size={17} /></Link></div><div className="about-media"><img src="/images/hero.webp" alt="Chill Gadgets smartphone design study" /></div></div>
    <div className="promo-grid info-points"><article className="panel"><h2>Your next upgrade</h2><p>Shop brand-new, used and UK-used devices. Compare listed specifications to find the fit for your work, school or everyday use.</p></article><article className="panel"><h2>Condition details</h2><p>Product pages show the selected condition and relevant details such as battery health, included accessories and cosmetic wear when recorded.</p></article><article className="panel"><h2>Help with your order</h2><p>Get a reference when you place an order. Use it to track progress or contact the store about payment and delivery.</p><Link className="text-link" to="/contact">Contact the store <ArrowUpRight size={15} /></Link></article></div>
  </div>
}
export function Contact() {
  const s=useSettings().data
  const [sent,setSent]=useState(false)
  const mutation=useMutation({mutationFn:({name,email,message}:{name:string;email:string;message:string})=>sendContact(name,email,message)})
  const submit=(e:FormEvent<HTMLFormElement>)=>{
    e.preventDefault();setSent(false)
    const form=e.currentTarget, fields=new FormData(form)
    mutation.mutate({name:String(fields.get('name')),email:String(fields.get('email')),message:String(fields.get('message'))},{onSuccess:()=>{form.reset();setSent(true)}})
  }
  return <div className="shell page"><Seo title="Contact" /><div className="page-intro"><h1>Let’s talk tech<span>.</span></h1><p>Ask about a product, delivery or an order.</p></div><div className="order-grid">
    <form className="panel stack" onSubmit={submit}><h2>Send a message</h2><label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={120} /></label><label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label><label>Message<textarea name="message" required rows={5} minLength={10} maxLength={3000} /></label><button className="button primary" disabled={mutation.isPending}>SEND MESSAGE <ArrowUpRight size={16} /></button>{sent&&<p role="status">Your message has been sent.</p>}{mutation.isError&&<ErrorMessage error={mutation.error} />}</form>
    <aside className="panel stack contact-details"><h2>Store information</h2>{s?.phone&&<a href={'tel:'+s.phone}><Phone size={17} />{s.phone}</a>}{s?.whatsapp&&<a href={whatsapp(s.whatsapp)}><MessageCircle size={17} />WhatsApp</a>}{s?.email&&<a href={'mailto:'+s.email}><Mail size={17} />{s.email}</a>}{s?.address&&<p><MapPin size={17} />{s.address}</p>}{s?.hours&&<p><Clock size={17} />{s.hours}</p>}{s?.map_url&&<a href={s.map_url} target="_blank" rel="noreferrer">View location <ArrowUpRight size={15} /></a>}
      {([['Instagram',s?.instagram],['Facebook',s?.facebook],['TikTok',s?.tiktok]] as const).filter(([,url])=>url).map(([label,url])=><a key={label} href={url} target="_blank" rel="noreferrer">{label}<ArrowUpRight size={15} /></a>)}
      {!s?.phone&&!s?.whatsapp&&!s?.email&&!s?.address&&!s?.hours&&<p>Use the contact form to reach the store.</p>}<Link className="text-link" to="/track-order">Track an order <ArrowUpRight size={15} /></Link></aside>
  </div></div>
}
export function Faq() {
  const query = useQuery({ queryKey: ['faqs'], queryFn: getFAQs })
  const answers = query.isSuccess ? query.data : shoppingFAQs
  return <div className="shell page support-page">
    <Seo title="Frequently asked questions" description="Answers about gadget condition, delivery, payment and order tracking at CHILL GADGETS." />
    <div className="page-intro"><Link to="/policies" className="text-link">Store policies <ArrowUpRight size={16} /></Link>
      <h1>Frequently asked questions<span>.</span></h1><p>Find answers about devices, ordering, delivery and after-sales support.</p>
    </div>
    <div className="support-layout">
      <div className="accordion">
        {answers.length ? answers.map(item => <details key={item.id}><summary>{item.question}</summary><p>{item.answer}</p></details>) : <p>Contact the store for questions about products and ordering.</p>}
      </div>
      <aside className="panel support-aside">
        <h2>Still need help?</h2><p>Have your order reference or product name handy when you contact us.</p>
        <Link className="text-link" to="/contact">Contact the store <ArrowUpRight size={16} /></Link>
        <Link className="text-link" to="/track-order">Track an order <ArrowUpRight size={16} /></Link>
      </aside>
    </div>
  </div>
}

const shoppingFAQs = [
  { id: 'condition', question: 'What do brand new, UK-used and used mean?', answer: 'Brand new describes unused stock. UK-used describes devices previously used in the UK. Used describes other pre-owned stock. Check each listing for its condition.' },
  { id: 'battery', question: 'Where can I see battery health?', answer: 'Battery health appears with the selected used-device configuration when the store has recorded it.' },
  { id: 'warranty', question: 'Where can I check warranty information?', answer: 'Check the selected product and configuration, or contact the store to confirm the available coverage.' },
  { id: 'delivery', question: 'How does delivery work?', answer: 'Enter your state and city at checkout to see the applicable delivery option. The store confirms delivery arrangements for locations without a listed fee.' },
  { id: 'payment', question: 'How do I pay for my order?', answer: 'Place your order and save your reference. Confirm payment and delivery arrangements with the store.' },
  { id: 'returns', question: 'How can I ask about a return?', answer: 'Contact the store with the item details and your order reference for current returns information.' },
  { id: 'authenticity', question: 'Can I ask for product verification?', answer: 'Contact the store with the product name or SKU for the item-specific verification details you need.' },
  { id: 'tracking', question: 'How do I track an order?', answer: 'Use the Track Order page and enter your order reference and checkout phone number.' },
  { id: 'accessories', question: 'How do I check accessory compatibility?', answer: 'Compare the listed compatibility with your exact device model. Contact the store if your model is missing.' },
]
export function Policy() {
  const delivery = useMatch('/delivery')
  const returns = useMatch('/returns')
  const settings=useSettings().data
  const label = delivery ? 'Delivery' : returns ? 'Returns' : 'Terms of use'
  const detail = delivery ? settings?.delivery_text : returns ? settings?.returns_text : settings?.terms_text
  return <div className="shell page support-page">
    <Seo title={label} />
    <div className="page-intro"><Link className="text-link" to="/policies">Store policies <ArrowUpRight size={16} /></Link><h1>{label}<span>.</span></h1></div>
    <article className="panel policy-copy">
      <p className="preserve-lines">{detail?.trim() || 'Contact the store for the current details.'}</p>
      <Link className="text-link" to="/contact">Contact the store <ArrowUpRight size={16} /></Link>
    </article>
  </div>
}
