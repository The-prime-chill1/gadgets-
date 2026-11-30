import { ArrowUpRight, FileText, LockKeyhole, PackageCheck, Truck } from 'lucide-react'
import { Link } from 'react-router-dom'
import Seo from '@/components/common/Seo'

const sections = [
  {
    title: 'Information you provide',
    text: 'When you place an order, we collect your name, email address, phone number, delivery details and any instructions you choose to share. We receive the information you submit through the contact form or newsletter signup.',
  },
  {
    title: 'How the store uses it',
    text: 'CHILL GADGETS uses that information to process and track orders, arrange delivery and reply to your messages. If you subscribe to store updates, the store uses the email address you provided to contact you about them.',
  },
  {
    title: 'Supabase and WhatsApp',
    text: 'The store uses Supabase for staff sign-in and to store order and contact data. If you continue on WhatsApp after placing an order, the site prepares a message containing your order reference and delivery details. You can review that message before you send it. WhatsApp handles the conversation under its own privacy policy.',
  },
  {
    title: 'Browser storage',
    text: 'The site uses browser storage to remember your shopping bag, wishlist and comparison selections and display a recent order receipt. Recent receipts are available in the checkout tab for up to 30 minutes. Staff sign-in uses browser storage for sessions. You can clear stored data from your browser settings.',
  },
]

export function Privacy() {
  return <div className="shell page support-page">
    <Seo title="Privacy policy" description="How CHILL GADGETS handles order and delivery information." />
    <div className="page-intro"><Link className="text-link" to="/policies">Store policies <ArrowUpRight size={16} /></Link>
      <h1>Privacy policy<span>.</span></h1><p>How CHILL GADGETS handles your information when you browse or place an order.</p>
    </div>
    <div className="support-layout">
      <article className="panel policy-copy">{sections.map(section => <section key={section.title}><h2>{section.title}</h2><p>{section.text}</p></section>)}</article>
      <aside className="panel support-aside"><LockKeyhole size={22} /><h2>Privacy questions</h2><p>Contact CHILL GADGETS to ask about your information or request a correction or deletion.</p><Link to="/contact" className="text-link">Contact the store <ArrowUpRight size={16} /></Link></aside>
    </div>
  </div>
}

const policies = [
  { Icon: LockKeyhole, to: '/privacy-policy', title: 'Privacy policy', text: 'How the store uses your order and delivery information.' },
  { Icon: FileText, to: '/terms', title: 'Terms of use', text: 'The terms that apply when you use the store.' },
  { Icon: Truck, to: '/delivery', title: 'Delivery', text: 'Where to check delivery information and arrangements.' },
  { Icon: PackageCheck, to: '/returns', title: 'Returns', text: 'How to ask about returning a purchase.' },
]

export function Policies() {
  return <div className="shell page support-page">
    <Seo title="Store policies" description="Find the CHILL GADGETS privacy, terms, delivery and returns pages." />
    <div className="page-intro"><h1>Store policies<span>.</span></h1><p>Information about shopping with CHILL GADGETS.</p></div>
    <div className="policy-grid">{policies.map(({ Icon, to, title, text }) => <Link key={to} to={to} className="panel policy-link"><Icon size={23} />
      <h2>{title}</h2><p>{text}</p><span className="text-link">Read policy <ArrowUpRight size={16} /></span>
    </Link>)}</div>
    <Link className="text-link" to="/faq">Frequently asked questions <ArrowUpRight size={16} /></Link>
  </div>
}
