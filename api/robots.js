export default function handler(_request,response) {
  const url=process.env.VITE_SITE_URL
  response.setHeader('Content-Type','text/plain; charset=utf-8')
  response.status(200).send(['User-agent: *','Allow: /','Disallow: /admin','Disallow: /account','Disallow: /checkout','Disallow: /order-success',...(url?['Sitemap: '+new URL('/sitemap.xml',url).href]:[])].join('\n')+'\n')
}
