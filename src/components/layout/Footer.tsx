import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useSettings } from '@/hooks/useCatalogue'
import { whatsapp } from '@/lib/format'
import { Brand, nav } from './Header'

export default function Footer() {
  const settings = useSettings().data
  const links = [
    ['Explore',[...nav, ['Deals','/deals']]],
    ['Customer support',[['Contact','/contact'],['FAQ','/faq'],['Delivery','/delivery'],['Returns','/returns'],['Track order','/track-order']]],
    ['Shopping tools',[['Wishlist','/wishlist'],['Compare','/compare'],['Shopping bag','/cart']]],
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
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} CHILL GADGETS</span>
      <nav aria-label="Store policies"><Link to="/privacy-policy">Privacy policy</Link><Link to="/policies">Store policies</Link><Link to="/terms">Terms of use</Link></nav>
      <a href="https://chilltechltd.com" target="_blank" rel="noreferrer">Built and Powered by CHILL TECH LTD <ArrowUpRight size={13} aria-hidden="true" /></a>
    </div>
  </div></footer>
}
