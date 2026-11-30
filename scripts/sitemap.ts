import { createClient } from '@supabase/supabase-js'
import type { Plugin } from 'vite'

const publicPages = [
  '/', '/shop', '/shop/phones', '/shop/laptops', '/shop/accessories', '/deals', '/compare',
  '/product/iphone-18-concept', '/about', '/contact', '/faq', '/privacy-policy', '/policies',
  '/delivery', '/returns', '/terms', '/track-order',
]

const xmlText = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function sitemapPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'store-sitemap',
    apply: 'build',
    async generateBundle() {
      const origin = env.VITE_SITE_URL
      if (!origin) return
      const routes = new Set(publicPages)
      if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY) {
        const store = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
        const signal = AbortSignal.timeout(5000)
        const categories = await store.from('categories').select('slug').abortSignal(signal)
        if (!categories.error) {
          categories.data.forEach(category => routes.add('/shop/' + category.slug))
          let lastId = ''
          while (!signal.aborted) {
            let page = store.from('products').select('id,slug').eq('published', true).eq('demo', false).order('id').limit(500)
            if (lastId) page = page.gt('id', lastId)
            const result = await page.abortSignal(signal)
            if (result.error) break
            result.data.forEach(product => routes.add('/product/' + product.slug))
            if (result.data.length < 500) break
            lastId = result.data.at(-1)!.id
          }
        }
      }

      const urls = [...routes].map(route => `  <url><loc>${xmlText(new URL(route, origin).href)}</loc></url>`)
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      })
    },
  }
}
