import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { getSiteOrigin } from '@/lib/site'
import { publicSeo, renderSeo } from '@/lib/seo'

export default function Seo({ title, description, structured, product, privatePage = false }: {
  title?: string; description?: string; structured?: object; product?: boolean; privatePage?: boolean
}) {
  const { pathname } = useLocation()
  const path = pathname.replace(/\/+$/, '') || '/'
  const fixedPage = !privatePage && publicSeo.has(path)
  const markup = renderSeo(getSiteOrigin(import.meta.env.VITE_SITE_URL), path, {
    title: fixedPage ? undefined : title, description: fixedPage ? undefined : description, structured, product, privatePage,
  })
  useEffect(() => {
    document.head.querySelectorAll('[data-store-seo]').forEach(tag => tag.remove())
    document.head.insertAdjacentHTML('beforeend', markup)
  }, [markup])
  return null
}
