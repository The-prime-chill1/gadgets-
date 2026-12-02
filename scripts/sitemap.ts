import { createClient } from '@supabase/supabase-js'
import type { Plugin } from 'vite'
import { getSiteOrigin } from '../src/lib/site'
import { categorySeo, publicSeo, renderSeo } from '../src/lib/seo'

const xmlText = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const headMarker = '<!--store-seo-->'
const validSlug = (slug: string) => /^[a-z0-9-]+$/.test(slug)

export function sitemapPlugin(env: Record<string, string>): Plugin {
  const origin = getSiteOrigin(env.VITE_SITE_URL)
  return {
    name: 'store-seo',
    transformIndexHtml(html, context) {
      if (!context.server) return html
      const route = new URL(context.originalUrl ?? '/', origin).pathname.replace(/\/+$/, '') || '/'
      return html.replace(headMarker, () => renderSeo(origin, publicSeo.has(route) ? route : null))
    },
    generateBundle: { order: 'post', async handler(_output, bundle) {
      const index = bundle['index.html']
      if (!index || index.type !== 'asset' || typeof index.source !== 'string' || !index.source.includes(headMarker)) {
        this.error('The store SEO marker is missing from the built index.html.')
      }
      const template = index.source
      const routes = new Map(publicSeo)
      if (env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY) {
        const store = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
        const signal = AbortSignal.timeout(10_000)
        await Promise.all([
          (async () => {
            const categories = await store.from('categories').select('slug,name,description').abortSignal(signal)
            if (categories.error) this.warn('Could not load catalogue categories for sitemap.xml.')
            else categories.data.forEach(category => {
              const path = '/shop/' + category.slug
              if (validSlug(category.slug) && !routes.has(path)) routes.set(path, categorySeo(category.name, category.description))
            })
          })(),
          (async () => {
            let lastId = ''
            while (true) {
              let page = store.from('products').select('id,slug,name,description').eq('published', true).eq('demo', false).order('id').limit(500)
              if (lastId) page = page.gt('id', lastId)
              const result = await page.abortSignal(signal)
              if (result.error) {
                this.warn('Could not load all published products for sitemap.xml.')
                break
              }
              result.data.forEach(product => {
                const path = '/product/' + product.slug
                if (validSlug(product.slug) && !routes.has(path)) routes.set(path, { title: product.name, description: product.description, product: true })
              })
              if (result.data.length < 500) break
              lastId = result.data.at(-1)!.id
            }
          })(),
        ])
      }

      const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
      for (const [route, options] of routes) {
        const html = template.replace(headMarker, () => renderSeo(origin, route, options))
        if (route === '/') index.source = html
        else emit(route.slice(1) + '/index.html', html)
      }
      emit('app.html', template.replace(headMarker, () => renderSeo(origin, null)))
      const privateHtml = template.replace(headMarker, () => renderSeo(origin, null, { privatePage: true }))
      emit('app-private.html', privateHtml)
      emit('404.html', privateHtml)

      const urls = [...routes.keys()].sort().map(route => `  <url><loc>${xmlText(new URL(route, origin).href)}</loc></url>`)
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
    } },
  }
}
