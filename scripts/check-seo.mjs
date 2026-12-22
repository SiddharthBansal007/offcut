// Checks the built site: npm run build && npm run check:seo
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const pages = readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
const problems = [];
const titles = new Map();
const descs = new Map();
const one = (h, re) => h.match(re)?.[1];
const ids = Object.fromEntries(pages.map((p) => [p.replaceAll('\\', '/'), new Set([...readFileSync(join('dist', p), 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
let placeholder = false;

for (const raw of pages) {
  const page = raw.replaceAll('\\', '/');
  const h = readFileSync(join('dist', raw), 'utf8');
  const bad = (m) => problems.push(`${page}: ${m}`);
  const title = one(h, /<title>([^<]*)<\/title>/);
  const desc = one(h, /<meta name="description" content="([^"]*)"/);
  if (!title) bad('no title');
  else if (title.length > 70) bad(`title is ${title.length} characters`);
  if (titles.has(title)) bad(`same title as ${titles.get(title)}`);
  titles.set(title, page);
  if (page !== '404.html') {
    if (!desc || desc.length < 70 || desc.length > 170) bad(`description is ${desc?.length ?? 0} characters`);
    if (descs.has(desc)) bad(`same description as ${descs.get(desc)}`);
    descs.set(desc, page);
    const canonical = one(h, /<link rel="canonical" href="([^"]*)"/);
    if (!canonical) bad('no canonical');
    else {
      const want = `/${page.replace(/index\.html$/, '')}`;
      if (new URL(canonical).pathname !== want) bad(`canonical is ${canonical}, expected path ${want}`);
      if (canonical.startsWith('https://example.com')) placeholder = true;
    }
    if (/content="noindex/.test(h)) bad('noindex');
  }
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) bad('needs exactly one h1');
  let prev = 0;
  for (const m of h.matchAll(/<h([1-6])[\s>]/g)) {
    if (+m[1] > prev + 1) bad(`heading jumps from h${prev} to h${m[1]}`);
    prev = +m[1];
  }
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const faq = JSON.parse(m[1])['@graph'].find((n) => n['@type'] === 'FAQPage');
      const plain = h.replace(/<script[\s\S]*?<\/script>/g, '').replaceAll('&#39;', "'").replaceAll('&amp;', '&');
      for (const q of faq?.mainEntity ?? []) if (!plain.includes(q.acceptedAnswer.text)) bad(`FAQ markup is not visible on the page: ${q.name}`);
    } catch (e) { bad(`structured data: ${e.message}`); }
  }
  for (const [, href] of h.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const [path, hash] = href.split('#');
    const file = (path.endsWith('/') ? `${path}index.html` : path).slice(1);
    if (!existsSync(join('dist', file))) bad(`broken link ${href}`);
    else if (hash && !ids[file]?.has(hash)) bad(`missing anchor ${href}`);
  }
}
for (const f of ['robots.txt', 'llms.txt', 'sitemap-index.xml', 'og.png', 'favicon.svg']) if (!existsSync(join('dist', f))) problems.push(`missing ${f}`);

if (placeholder) console.warn('Heads up: SITE_URL is not set, so addresses point at example.com.');
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`${pages.length} pages checked, no problems found.`);
