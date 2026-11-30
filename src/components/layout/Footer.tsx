import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useSettings } from '@/hooks/useCatalogue'
import { whatsapp } from '@/lib/format'
import { Brand, nav } from './Header'

export default function Footer() {
  const settings = useSettings().data
  const links = [
    ['Explore',nav.slice(0,6)],
    ['Customer support',[['Contact','/contact'],['FAQ','/faq'],['Delivery','/delivery'],['Returns','/returns'],['Track order','/track-order']]],
    ['Account',[['Login','/login'],['My account','/account'],['My orders','/account/orders'],['Wishlist','/account/wishlist'],['Compare','/compare']]],
  ] as const
  const social = [
    ['WhatsApp',settings?.whatsapp ? whatsapp(settings.whatsapp) : ''],
    ['Instagram',settings?.instagram],['Facebook',settings?.facebook],['TikTok',settings?.tiktok],['Email',settings?.email ? 'mailto:' + settings.email : ''],
  ].filter(([,href]) => href)
  return <footer className="site-footer"><div className="shell">
    <div className="footer-grid">
      <div><Brand /><p>Premium Gadgets. Trusted Deals.</p></div>
      {links.map(([title,items]) => <div key={title}><h3>{title}</h3>{items.map(([label,url]) => <Link key={url} to={url}>{label}</Link>)}</div>)}
      <div><h3>Connect</h3>{social.length ? social.map(([label,url]) => <a key={label} href={url}>{label}<ArrowUpRight size={13} /></a>) : <Link to="/contact">Contact the store</Link>}</div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} CHILL GADGETS</span><a href="https://chilltechltd.com" target="_blank" rel="noreferrer">Built and Powered by CHILL TECH LTD <ArrowUpRight size={13} /></a></div>
  </div></footer>
}
