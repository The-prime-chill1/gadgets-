import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getSiteOrigin } from '@/lib/site'

export default function Seo({ title, description = 'Discover premium smartphones, laptops and accessories at CHILL GADGETS.', image, structured, privatePage = false }: {
  title: string; description?: string; image?: string; structured?: object; privatePage?: boolean
}) {
  const { pathname } = useLocation()
  const jsonLd = structured ? JSON.stringify(structured) : ''
  useEffect(() => {
    const origin = getSiteOrigin(import.meta.env.VITE_SITE_URL)
    const canonical = new URL(origin)
    canonical.pathname = pathname.replace(/\/+$/, '') || '/'
    const pageTitle = title ? `${title} | CHILL GADGETS` : 'CHILL GADGETS — Premium gadgets. Trusted deals.'
    document.title = pageTitle
    const tags: Element[] = []
    const meta = (attribute: 'name' | 'property', name: string, value: string) => {
      let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`)
      if (!element) { element = document.createElement('meta'); element.setAttribute(attribute, name); document.head.append(element); tags.push(element) }
      element.content = value
    }
    meta('name','description',description)
    meta('property','og:title',pageTitle)
    meta('property','og:description',description)
    meta('property','og:url',canonical.href)
    meta('property','og:type',structured ? 'product' : 'website')
    if (image) meta('property','og:image',new URL(image, origin).href)
    if (privatePage) meta('name','robots','noindex, nofollow')
    const link = document.createElement('link')
    link.rel = 'canonical'; link.href = canonical.href
    document.head.append(link); tags.push(link)
    if (jsonLd) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.textContent = jsonLd
      document.head.append(script); tags.push(script)
    }
    return () => tags.forEach(tag => tag.remove())
  }, [pathname,title,description,image,jsonLd,privatePage])
  return null
}
