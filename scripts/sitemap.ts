import { createClient } from '@supabase/supabase-js'
import type { Plugin } from 'vite'
import { getSiteOrigin, storeDepartments } from '../src/lib/site'

const publicPages = [
  '/', '/shop', ...storeDepartments.map(([slug]) => '/shop/' + slug), '/deals', '/compare',
  '/product/iphone-18-concept', '/about', '/contact', '/faq', '/privacy-policy', '/policies',
  '/delivery', '/returns', '/terms', '/track-order',
]

const xmlText = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function sitemapPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'store-sitemap',
    apply: 'build',
    async generateBundle() {
      const origin = getSiteOrigin(env.VITE_SITE_URL)
      const routes = new Set(publicPages)
      if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY) {
        const store = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
        const signal = AbortSignal.timeout(10_000)
        await Promise.all([
          (async () => {
            const categories = await store.from('categories').select('slug').abortSignal(signal)
            if (categories.error) this.warn('Could not load catalogue categories for sitemap.xml.')
            else categories.data.forEach(category => routes.add('/shop/' + encodeURIComponent(category.slug)))
          })(),
          (async () => {
            let lastId = ''
            while (true) {
              let page = store.from('products').select('id,slug').eq('published', true).eq('demo', false).order('id').limit(500)
              if (lastId) page = page.gt('id', lastId)
              const result = await page.abortSignal(signal)
              if (result.error) {
                this.warn('Could not load all published products for sitemap.xml.')
                break
              }
              result.data.forEach(product => routes.add('/product/' + encodeURIComponent(product.slug)))
              if (result.data.length < 500) break
              lastId = result.data.at(-1)!.id
            }
          })(),
        ])
      }

      const urls = [...routes].sort().map(route => `  <url><loc>${xmlText(new URL(route, origin).href)}</loc></url>`)
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', origin).href}\n`,
      })
    },
  }
}
