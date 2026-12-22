// The page checker and the robots.txt builder. Everything runs in the browser.

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const words = (s) => (s.trim().match(/\S+/g) || []).length;
const squash = (s) => (s || '').replace(/\s+/g, ' ').trim();

const LEANING = /^(this|that|these|those|it|they|he|she|here|such|as (mentioned|noted|we)|however|but|and|so|also)\b/i;
const THROAT = /(in today['’]s|in this (article|post|guide|page)|ever[- ]evolving|have you ever|since the dawn|welcome to|let['’]s dive|we all know|for thousands of years|look no further)/i;

function judge(opening) {
  if (THROAT.test(opening)) return ['fix', 'Opens with a warm-up. Start with the answer.'];
  if (LEANING.test(opening)) return ['look', 'Leans on the text before it. Name the subject.'];
  if (words(opening) > 40) return ['look', 'Long first sentence. Split it so the point lands sooner.'];
  if (words(opening) < 5) return ['look', 'Very short opening. Check that it says something on its own.'];
  return ['ok', 'Makes sense on its own.'];
}
// "No." or "Not for Google." needs the sentence after it, so take both.
const firstSentence = (s) => {
  const parts = s.match(/.*?[.!?]+["”’)]*(?=\s|$)/g) || [s];
  return words(parts[0]) < 5 && parts[1] ? parts[0] + parts[1] : parts[0];
};

function passagesFrom(root) {
  const out = [];
  let head = '';
  let taken = true;
  for (const n of root.querySelectorAll('h1,h2,h3,p,li')) {
    if (n.closest('nav,footer,form,button,dialog,[aria-hidden="true"],template')) continue;
    const text = squash(n.textContent);
    if (!text || (n.tagName === 'LI' && n.querySelector('h1,h2,h3,p'))) continue;
    if (/^H[1-3]$/.test(n.tagName)) {
      head = text;
      taken = false;
    } else if (!taken && words(text) > 2) {
      out.push({ head, text });
      taken = true;
    }
  }
  return out;
}

function checkHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const meta = (n) => doc.querySelector(`meta[name="${n}" i]`)?.getAttribute('content')?.trim() || '';
  const checks = [];
  const add = (status, title, note) => checks.push({ status, title, note });

  const robots = `${meta('robots')},${meta('googlebot')}`.toLowerCase();
  if (/noindex|(^|,)\s*none\b/.test(robots)) add('fix', 'Page is set to noindex', 'Search engines are told to leave it out, so it cannot be quoted. Remove the tag if that is not what you want.');
  else if (/nosnippet|max-snippet:\s*0/.test(robots)) add('fix', 'Snippets are turned off', 'Google only shows pages in its AI features when they can appear with a snippet.');
  else add('ok', 'Allowed to be indexed and quoted', 'No noindex or nosnippet in the meta tags. Check robots.txt separately.');

  const body = doc.body.cloneNode(true);
  body.querySelectorAll('script,style,noscript,template,svg').forEach((n) => n.remove());
  const count = words(body.textContent);
  if (count < 120) add('fix', `Only ${count} words are in the HTML`, 'If the page shows more than this, JavaScript is adding it later, and some AI crawlers do not run JavaScript.');
  else add('ok', `${count.toLocaleString('en')} words are in the HTML`, 'The text is there before any script runs.');

  const title = squash(doc.title);
  if (!title) add('fix', 'No title', 'Add a <title> that names the topic and the site.');
  else if (title.length > 70) add('look', `Title is ${title.length} characters`, 'There is no hard limit, but long titles usually get cut in results.');
  else add('ok', 'Title is set', title);

  const desc = meta('description');
  if (!desc) add('look', 'No meta description', 'Search engines will write their own from the page.');
  else add('ok', 'Meta description is set', desc);

  const h1 = doc.querySelectorAll('h1').length;
  if (h1 === 1) add('ok', 'One main heading', squash(doc.querySelector('h1').textContent));
  else add(h1 ? 'look' : 'fix', h1 ? `${h1} main headings` : 'No main heading', 'One h1 makes the topic of the page plain.');

  const subs = doc.querySelectorAll('h2,h3').length;
  if (subs < 2 && count > 300) add('look', 'Few subheadings', 'Headings help people and machines find the part they need.');
  else add('ok', `${subs} ${subs === 1 ? 'subheading' : 'subheadings'}`, 'The page has a structure to navigate.');

  const canon = doc.querySelector('link[rel="canonical" i]')?.getAttribute('href');
  add(canon ? 'ok' : 'look', canon ? 'Canonical address is set' : 'No canonical address', canon || 'Add one if the same page is reachable at more than one address.');

  const ld = [...doc.querySelectorAll('script[type="application/ld+json" i]')];
  const broken = ld.filter((s) => { try { JSON.parse(s.textContent); return false; } catch { return true; } });
  if (broken.length) add('fix', 'Structured data does not parse', 'There is a JSON error in it, so nothing will read it.');
  else if (ld.length) add('ok', 'Structured data parses', 'Make sure it only describes what is visible on the page.');
  else add('look', 'No structured data', 'Google does not require it for AI features. It can still help with rich results.');

  const dated = doc.querySelector('time') || /"date(Published|Modified)"/.test(html);
  add(dated ? 'ok' : 'look', dated ? 'Carries a date' : 'No date found', dated ? 'Readers can see how current it is.' : 'Show when the page was last checked, if the facts can go out of date.');

  const noAlt = [...doc.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).length;
  if (noAlt) add('fix', `${noAlt} ${noAlt === 1 ? 'image has' : 'images have'} no alt text`, 'Describe the image, or use an empty alt if it is only decoration.');

  return { checks, passages: passagesFrom(body) };
}

function checkText(text) {
  const passages = text.split(/\n\s*\n/).map(squash).filter((t) => words(t) > 2).map((t) => ({ head: '', text: t }));
  return { checks: [], passages };
}

const ICONS = {
  ok: 'M4 10.5 8 14.5 16 6',
  look: 'M10 4.5v7M10 15v.5',
  fix: 'M5 5l10 10M15 5 5 15',
};
const LABEL = { ok: 'Fine', look: 'Worth a look', fix: 'Fix' };
function icon(kind) {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 20 20');
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', LABEL[kind]);
  s.setAttribute('class', `icon ${kind}`);
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', ICONS[kind]);
  s.append(p);
  return s;
}

const form = document.querySelector('[data-checker]');
if (form) {
  const input = form.querySelector('textarea');
  const out = document.querySelector('[data-results]');
  const error = form.querySelector('[data-error]');

  const show = ({ checks, passages }) => {
    out.replaceChildren();
    const judged = passages.map((p) => {
      const opening = firstSentence(p.text);
      const [status, note] = judge(opening);
      return { ...p, opening, status, note };
    });
    const all = [...checks, ...judged];
    const n = (s) => all.filter((c) => c.status === s).length;
    const h = el('h3', 'result-title', n('fix') ? `${n('fix')} to fix, ${n('look')} worth a look` : n('look') ? `Nothing broken, ${n('look')} worth a look` : 'Nothing to fix');
    h.tabIndex = -1;
    out.append(h);

    const order = { fix: 0, look: 1, ok: 2 };
    if (checks.length) {
      const list = el('ul', 'checks');
      checks.sort((a, b) => order[a.status] - order[b.status]).forEach((c) => {
        const li = el('li');
        const d = el('div');
        d.append(el('strong', '', c.title), el('p', '', c.note));
        li.append(icon(c.status), d);
        list.append(li);
      });
      out.append(list);
    }
    if (judged.length) {
      out.append(el('h4', '', 'How each passage opens'));
      const list = el('ul', 'cuttings');
      judged.slice(0, 24).forEach((p) => {
        const li = el('li', p.status);
        if (p.head) li.append(el('strong', '', p.head));
        li.append(el('q', '', p.opening.length > 220 ? `${p.opening.slice(0, 217)}...` : p.opening));
        const note = el('p');
        note.append(icon(p.status), document.createTextNode(p.note));
        li.append(note);
        list.append(li);
      });
      out.append(list);
      if (judged.length > 24) out.append(el('p', 'small', `Showing the first 24 of ${judged.length} passages.`));
    }
    out.hidden = false;
    h.focus({ preventScroll: true });
    out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };

  const run = () => {
    const v = input.value.trim();
    error.textContent = '';
    input.removeAttribute('aria-invalid');
    if (words(v) < 5) {
      error.textContent = /^https?:\/\/\S+$/.test(v)
        ? 'That is an address. Browsers cannot read other sites from here, so open the page, view its source, and paste that.'
        : 'Paste the page source or a few paragraphs first.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    show(/<(html|head|body|div|p|h1|main|article|section)\b/i.test(v) ? checkHtml(v) : checkText(v));
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  form.querySelector('[data-self]').addEventListener('click', async () => {
    try {
      const res = await fetch(location.pathname);
      if (!res.ok) throw new Error(res.status);
      input.value = await res.text();
      run();
    } catch {
      error.textContent = 'This page could not be loaded again. Check your connection and try once more.';
    }
  });
}

const builder = document.querySelector('[data-robots]');
if (builder) {
  const boxes = [...builder.querySelectorAll('input[type="checkbox"]')];
  const presets = [...builder.querySelectorAll('input[name="preset"]')];
  const code = builder.querySelector('code');
  const copy = builder.querySelector('[data-copy]');
  const allow = {
    quote: (job) => job !== 'training',
    open: () => true,
    closed: (job, ua) => ua === 'Googlebot' || ua === 'Bingbot',
  };
  const write = () => {
    const blocked = boxes.filter((b) => !b.checked).map((b) => `User-agent: ${b.value}`);
    code.textContent = [
      ...(blocked.length ? [...blocked, 'Disallow: /', ''] : []),
      'User-agent: *', 'Allow: /', '', 'Sitemap: https://www.your-domain.com/sitemap.xml',
    ].join('\n');
  };
  presets.forEach((p) => p.addEventListener('change', () => {
    boxes.forEach((b) => { b.checked = allow[p.value](b.dataset.job, b.value); });
    write();
  }));
  boxes.forEach((b) => b.addEventListener('change', () => {
    presets.forEach((p) => { p.checked = boxes.every((x) => x.checked === allow[p.value](x.dataset.job, x.value)); });
    write();
  }));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      copy.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(code);
      copy.textContent = 'Selected, press Ctrl+C';
    }
    setTimeout(() => { copy.textContent = 'Copy file'; }, 2200);
  });
  write();
}

const wipe = document.querySelector('[data-wipe]');
if (wipe) {
  const range = wipe.querySelector('input');
  const set = () => wipe.style.setProperty('--at', `${range.value}%`);
  range.addEventListener('input', set);
  set();
}
