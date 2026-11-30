import { createClient } from '@supabase/supabase-js'

const routes=['/','/shop','/deals','/compare','/product/iphone-18-concept','/about','/contact','/faq','/delivery','/returns','/track-order']
const xmlEscape=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;')

export default async function handler(_request,response) {
  const settings=[process.env.VITE_SUPABASE_URL,process.env.VITE_SUPABASE_PUBLISHABLE_KEY,process.env.VITE_SITE_URL]
  if(settings.some(value=>!value))return response.status(503).send('Sitemap configuration unavailable')
  const [url,key,origin]=settings
  const supabase=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})
  try {
    const categories=await supabase.from('categories').select('slug')
    if(categories.error) throw categories.error
    const slugs=[...routes,...categories.data.map(row=>'/shop/'+row.slug)]
    let lastId=''
    while(true){
      let request=supabase.from('products').select('id,slug').eq('published',true).eq('demo',false).order('id').limit(500)
      if(lastId)request=request.gt('id',lastId)
      const rows=await request
      if(rows.error)throw rows.error
      slugs.push(...rows.data.map(row=>'/product/'+row.slug))
      if(rows.data.length<500)break
      lastId=rows.data.at(-1).id
    }
    response.setHeader('Content-Type','application/xml; charset=utf-8')
    response.setHeader('Cache-Control','s-maxage=1800, stale-while-revalidate=86400')
    return response.status(200).send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+slugs.map(path=>'<url><loc>'+xmlEscape(new URL(path,origin).href)+'</loc></url>').join('')+'</urlset>')
  } catch {
    return response.status(503).send('Sitemap temporarily unavailable')
  }
}
