import { ArrowRight, FileText, LockKeyhole, PackageCheck, Truck } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import Seo from '@/components/common/Seo'
import { useSettings } from '@/hooks/useCatalogue'

const sections = [
  {
    id: 'information-you-provide',
    title: 'Information you provide',
    text: 'When you place an order, we collect your name, email address, phone number, delivery details and any instructions you choose to share. We receive the information you submit through the contact form or newsletter signup.',
  },
  {
    id: 'how-the-store-uses-it',
    title: 'How the store uses it',
    text: 'CHILL GADGETS uses that information to process and track orders, arrange delivery and reply to your messages. If you subscribe to store updates, the store uses the email address you provided to contact you about them.',
  },
  {
    id: 'supabase-and-whatsapp',
    title: 'Supabase and WhatsApp',
    text: 'The store uses Supabase for staff sign-in and to store order and contact data. If you continue on WhatsApp after placing an order, the site prepares a message containing your order reference and delivery details. You can review that message before you send it. WhatsApp handles the conversation under its own privacy policy.',
  },
  {
    id: 'browser-storage',
    title: 'Browser storage',
    text: 'The site uses browser storage to remember your shopping bag, wishlist and comparison selections and display a recent order receipt. Recent receipts are available in the checkout tab for up to 30 minutes. Staff sign-in uses browser storage for sessions. You can clear stored data from your browser settings.',
  },
]

const policies = {
  delivery: {
    Icon: Truck, to: '/delivery', title: 'Delivery',
    description: 'Check delivery options, confirm arrangements and track your order.',
    field: 'delivery_text', link: ['/track-order', 'Track your order'],
    guidance: [
      ['Check delivery at checkout', 'Enter your state and city to see the delivery option for your address. When checkout shows a delivery fee, it appears in the order summary. If no fee is listed, contact the store to confirm the cost and arrangements.'],
      ['Keep your order reference', 'Your receipt shows the reference you need to track your order. Use it with the phone number you entered at checkout.'],
    ],
  },
  returns: {
    Icon: PackageCheck, to: '/returns', title: 'Returns',
    description: 'Find out how to contact the store about a return.',
    field: 'returns_text', link: ['/track-order', 'Find your order status'],
    guidance: [
      ['Ask about a return', 'Contact the store with your order reference, the item name or SKU and the reason for the request. Ask about eligibility, next steps and any applicable deadlines before sending an item back.'],
    ],
  },
  terms: {
    Icon: FileText, to: '/terms', title: 'Terms of use',
    description: 'Read about product listings, placing an order and confirming payment.',
    field: 'terms_text', link: ['/faq', 'Read the shopping FAQ'],
    guidance: [
      ['Check your product details', 'Review the selected condition, configuration and price before adding a product to your bag. Contact the store if you need details about a used device, included accessories or warranty coverage.'],
      ['Placing an order', 'Checkout records your order and issues a reference. Use that reference to confirm payment and delivery arrangements with the store.'],
    ],
  },
  privacy: {
    Icon: LockKeyhole, to: '/privacy-policy', title: 'Privacy policy',
    description: 'Learn how CHILL GADGETS uses information you provide when you browse or place an order.',
  },
} as const

function PolicyHeading({ title, description }: { title: string; description: string }) {
  return <>
    <Seo title={title} description={description} />
    <nav className="breadcrumb policy-breadcrumb" aria-label="Breadcrumb">
      <Link to="/">Home</Link><span aria-hidden="true">/</span>
      {title === 'Store policies' ? <span aria-current="page">{title}</span> : <>
        <Link to="/policies">Store policies</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span>
      </>}
    </nav>
    <header className="page-intro policy-heading"><h1>{title}<span>.</span></h1><p>{description}</p></header>
  </>
}

function PolicyNav() {
  return <nav className="panel policy-nav" aria-label="Browse store policies">
    {Object.values(policies).map(({ Icon, to, title }) =>
      <NavLink key={to} to={to} end><Icon size={18} aria-hidden="true" />{title}</NavLink>
    )}
  </nav>
}

export function Privacy() {
  const { title, description } = policies.privacy
  return <div className="shell page support-page">
    <PolicyHeading title={title} description={description} />
    <div className="policy-layout">
      <div className="policy-sidebar">
        <PolicyNav />
        <nav className="panel policy-nav policy-contents" aria-label="On this page">
          <h2>On this page</h2>
          {sections.map(section => <a key={section.id} href={'#' + section.id}>{section.title}</a>)}
        </nav>
      </div>
      <article className="panel policy-copy">
        {sections.map(section => <section key={section.id} id={section.id}><h2>{section.title}</h2><p>{section.text}</p></section>)}
        <section>
          <h2>Questions about your information</h2>
          <p>Contact the store to ask about your information or request a correction or deletion.</p>
          <Link to="/contact" className="text-link">Contact the store <ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
      </article>
    </div>
  </div>
}

export function Policy({ kind }: { kind: 'delivery' | 'returns' | 'terms' }) {
  const policy = policies[kind]
  const settings = useSettings()
  const content = settings.data?.[policy.field]?.trim()
  return <div className="shell page support-page">
    <PolicyHeading title={policy.title} description={policy.description} />
    <div className="policy-layout">
      <PolicyNav />
      <div className="policy-body">
        <article className="panel policy-copy">
          {content ? <p className="preserve-lines">{content}</p> : policy.guidance.map(([title, text]) =>
            <section key={title}><h2>{title}</h2><p>{text}</p></section>
          )}
        </article>
        <aside className="panel support-aside">
          <h2>Need more information?</h2>
          <div className="inline-fields">
            <Link className="text-link" to="/contact">Contact the store <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link className="text-link" to={policy.link[0]}>{policy.link[1]} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </aside>
      </div>
    </div>
  </div>
}

export function Policies() {
  return <div className="shell page support-page">
    <PolicyHeading title="Store policies" description="Find delivery and returns information, terms of use and how we handle your information." />
    <div className="policy-grid">{Object.values(policies).map(({ Icon, to, title, description }) => <Link key={to} to={to} className="panel policy-link">
      <span className="policy-icon"><Icon size={23} aria-hidden="true" /></span>
      <h2>{title}</h2><p>{description}</p><ArrowRight className="policy-arrow" size={20} aria-hidden="true" />
    </Link>)}</div>
    <aside className="panel support-aside policy-support">
      <h2>Shopping help</h2>
      <div className="inline-fields">
        <Link className="text-link" to="/faq">Frequently asked questions <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link className="text-link" to="/contact">Contact the store <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </aside>
  </div>
}
