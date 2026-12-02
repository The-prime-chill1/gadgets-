import { storeDepartments } from './site'

const storeName = 'CHILL GADGETS'
const storeTitle = 'CHILL GADGETS | Phones, Laptops & Accessories in Nigeria'
const storeDescription = 'Shop premium smartphones, laptops and accessories at CHILL GADGETS. Explore new and UK-used gadgets, delivery options and WhatsApp support in Nigeria.'
const imageAlt = 'CHILL GADGETS — Premium gadgets. Trusted deals. Two blue smartphones on an ice-blue background.'

export type SeoOptions = {
  title?: string
  description?: string
  structured?: object
  product?: boolean
  privatePage?: boolean
}

export const publicSeo = new Map<string, SeoOptions>([
  ['/', {}],
  ['/shop', { title: 'Shop phones, laptops & accessories', description: 'Explore new and UK-used phones, laptops, tablets, wearables and accessories in the CHILL GADGETS catalogue.' }],
  ...storeDepartments.map(([slug, name]): [string, SeoOptions] => ['/shop/' + slug, categorySeo(name)]),
  ['/deals', { title: 'Gadget deals', description: 'Browse current offers on phones, laptops and other tech at CHILL GADGETS.' }],
  ['/compare', { title: 'Compare gadgets', description: 'Compare prices and specifications for up to four products side by side.' }],
  ['/product/iphone-18-concept', { title: 'iPhone 18 Pro Max concept', description: 'Explore an independent iPhone-inspired 3D design study and its finishes. This concept is not a product listing.' }],
  ['/about', { title: 'About', description: 'Meet CHILL GADGETS, a Nigerian retailer for premium smartphones, laptops, tablets, wearables and everyday accessories.' }],
  ['/contact', { title: 'Contact', description: 'Contact CHILL GADGETS for help with a product, delivery or an order.' }],
  ['/faq', { title: 'Frequently asked questions', description: 'Answers about gadget condition, delivery, payment and order tracking at CHILL GADGETS.' }],
  ['/privacy-policy', { title: 'Privacy policy', description: 'Learn how CHILL GADGETS handles personal information from checkout and customer support.' }],
  ['/policies', { title: 'Store policies', description: 'Find the CHILL GADGETS delivery, returns, terms and privacy policies.' }],
  ['/delivery', { title: 'Delivery', description: 'Learn about delivery options and how delivery fees are calculated for CHILL GADGETS orders.' }],
  ['/returns', { title: 'Returns', description: 'Find CHILL GADGETS return information and how to contact the store about your order.' }],
  ['/terms', { title: 'Terms', description: 'Read the terms for browsing and ordering from CHILL GADGETS.' }],
  ['/track-order', { title: 'Track your order', description: 'Check your CHILL GADGETS order using your order reference and the phone number used at checkout.' }],
])

export function categorySeo(name: string, description?: string) {
  return { title: `Shop ${name}`, description: description?.trim() || `Browse ${name.toLowerCase()} at CHILL GADGETS and compare available models, prices and specifications.` }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
}

function summarize(value: string) {
  const text = value.replace(/\s+/g, ' ').trim()
  return text.length > 165 ? text.slice(0, 162).replace(/\s+\S*$/, '') + '…' : text
}

export function renderSeo(origin: string, pathname: string | null, options: SeoOptions = {}) {
  const path = pathname === null ? null : pathname.replace(/\/+$/, '') || '/'
  const page = path ? publicSeo.get(path) : undefined
  const title = options.title || page?.title
  const pageTitle = title ? `${title} | ${storeName}` : storeTitle
  const description = summarize(options.description?.trim() || page?.description || storeDescription)
  const absolute = (pathname: string) => new URL(pathname, origin).href
  const canonicalUrl = path ? absolute('/' + path.replace(/^\/+/, '')) : null
  const meta = (attribute: 'name' | 'property', name: string, content: string) =>
    `<meta data-store-seo ${attribute}="${name}" content="${escapeHtml(content)}">`
  const tags = [`<title data-store-seo>${escapeHtml(pageTitle)}</title>`, meta('name', 'description', description)]

  if (options.privatePage) return [...tags, meta('name', 'robots', 'noindex, nofollow')].join('\n    ')

  if (canonicalUrl) tags.push(`<link data-store-seo rel="canonical" href="${escapeHtml(canonicalUrl)}">`)
  const socialImage = absolute('/images/social/glacier-og.jpg')
  const openGraph: Record<string, string> = {
    'og:type': options.product ? 'product' : 'website',
    'og:site_name': storeName,
    'og:locale': 'en_NG',
    'og:title': pageTitle,
    'og:description': description,
    'og:image': socialImage,
    'og:image:type': 'image/jpeg',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': imageAlt,
  }
  if (canonicalUrl) openGraph['og:url'] = canonicalUrl
  for (const [name, content] of Object.entries(openGraph)) tags.push(meta('property', name, content))
  for (const [name, content] of Object.entries({
    'twitter:card': 'summary_large_image', 'twitter:title': pageTitle, 'twitter:description': description,
    'twitter:image': absolute('/images/social/glacier-x.jpg'), 'twitter:image:alt': imageAlt,
  })) tags.push(meta('name', name, content))

  const structured = options.structured ?? (path === '/' ? {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': absolute('/#organization'), name: storeName, url: absolute('/'), logo: absolute('/icons/icon-512.png') },
      { '@type': 'WebSite', '@id': absolute('/#website'), name: storeName, url: absolute('/'), publisher: { '@id': absolute('/#organization') }, inLanguage: 'en-NG' },
    ],
  } : undefined)
  if (structured) tags.push(`<script data-store-seo type="application/ld+json">${JSON.stringify(structured).replaceAll('<', '\\u003c')}</script>`)
  return tags.join('\n    ')
}
