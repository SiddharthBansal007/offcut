export const GET = ({ site }) =>
  new Response(`# Search, training and on-request AI crawlers are all welcome here.\nUser-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
