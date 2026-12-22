// Draws the example article, the answer slip and the cutting mat onto 2D canvases.
// The bakery is a made-up example. It is labelled as one on the page.
export const W = 1024;
export const H = 1448;

export const PIECES = [
  { id: 'nav', y0: 0, y1: 92 },
  { id: 'title', y0: 92, y1: 318 },
  { id: 'intro', y0: 318, y1: 494 },
  { id: 'counter', y0: 494, y1: 688 },
  { id: 'freezer', y0: 688, y1: 882 },
  { id: 'fridge', y0: 882, y1: 1076 },
  { id: 'reviews', y0: 1076, y1: 1236 },
  { id: 'author', y0: 1236, y1: 1344 },
  { id: 'footer', y0: 1344, y1: 1448 },
];

export const QUESTIONS = {
  counter: { q: 'How long does sourdough last?', piece: 'counter', a: 'Four to five days on the counter' },
  freezer: { q: 'Can I freeze sourdough?', piece: 'freezer', a: 'Yes, slice it and then freeze it' },
  price: { q: 'What does a loaf cost?', piece: null, a: 'Quoted from another bakery' },
};

const INK = '#12211b';
const SOFT = '#55645d';
const PAPER = '#f7f8f3';
const display = (px) => `800 ${px}px "Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif`;
const serif = (px, w = 400) => `${w} ${px}px "Source Serif 4 Variable", Georgia, serif`;
const sans = (px, w = 500) => `${w} ${px}px "Schibsted Grotesk Variable", Arial, sans-serif`;

function wrap(ctx, text, x, y, max, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      ctx.fillText(line, x, y);
      line = word;
      y += lh;
    } else line = next;
  }
  ctx.fillText(line, x, y);
  return y;
}

function make(w, h, scale) {
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.textBaseline = 'alphabetic';
  return [c, ctx];
}

export function drawArticle(scale = 2, rendered = true) {
  const [c, x] = make(W, H, scale);
  const m = 84;
  const max = W - m * 2;
  x.fillStyle = PAPER;
  x.fillRect(0, 0, W, H);

  x.fillStyle = INK;
  x.font = sans(25, 700);
  x.fillText('Hollow Lane Bakery', m, 58);
  x.font = sans(22, 500);
  x.fillStyle = SOFT;
  x.textAlign = 'right';
  x.fillText('Bread    Classes    Visit', W - m, 58);
  x.textAlign = 'left';
  x.fillStyle = INK;
  x.fillRect(m, 84, max, 2);

  x.font = display(128);
  wrap(x, 'How long does sourdough keep?', m, 198, max, 104);

  const para = (y, head, body) => {
    x.fillStyle = INK;
    if (head) {
      x.font = sans(33, 700);
      x.fillText(head, m, y);
      y += 47;
    }
    x.font = serif(32);
    wrap(x, body, m, y, max, 43);
  };
  para(372, null, 'Bread has been part of human life for thousands of years, and few things feel as welcoming as a fresh loaf shared with people you love.');
  para(546, 'On the counter', 'A whole sourdough loaf keeps for four to five days at room temperature, stored in a paper bag or cut side down on a board.');
  para(740, 'In the freezer', 'Slice the loaf first, then freeze it for up to three months. Toast the slices straight from frozen.');
  para(934, 'Not in the fridge', 'Cold makes bread go stale faster. A loaf in the fridge turns firm sooner than one left out on the counter.');

  if (rendered) {
    x.fillStyle = '#e3ebe2';
    x.fillRect(m, 1096, max, 120);
    x.fillStyle = INK;
    x.font = sans(28, 700);
    x.fillText('Customer reviews', m + 28, 1146);
    x.font = sans(25, 500);
    x.fillText('“Still soft on day four.”', m + 28, 1186);
  } else {
    x.strokeStyle = '#d23c17';
    x.lineWidth = 3;
    x.setLineDash([14, 10]);
    x.strokeRect(m, 1096, max, 120);
    x.setLineDash([]);
    x.fillStyle = '#b5300f';
    x.font = sans(27, 600);
    x.fillText('Nothing here until JavaScript runs', m + 28, 1166);
  }

  x.fillStyle = INK;
  x.font = sans(26, 700);
  x.fillText('Written by the head baker', m, 1288);
  x.fillStyle = SOFT;
  x.font = sans(24, 500);
  x.fillText('Updated this month', m, 1322);
  x.fillStyle = INK;
  x.fillRect(m, 1366, max, 2);
  x.fillStyle = SOFT;
  x.font = sans(21, 500);
  x.fillText('Example page. Hollow Lane Bakery is not a real shop.', m, 1410);
  return c;
}

export function drawAnswer(key, scale = 1.5) {
  const { q, a, piece } = QUESTIONS[key];
  const [c, x] = make(1200, 900, scale);
  x.fillStyle = '#ffe14d';
  x.fillRect(0, 0, 1200, 900);
  x.fillStyle = INK;
  x.font = sans(34, 600);
  x.fillText(q, 72, 106);
  x.font = display(104);
  const y = wrap(x, a, 72, 226, 1056, 92);
  if (!piece) {
    x.strokeStyle = INK;
    x.lineWidth = 3;
    x.setLineDash([14, 10]);
    x.strokeRect(72, y + 70, 1056, 260);
    x.setLineDash([]);
    x.font = sans(36, 600);
    x.fillText('No passage on this page answers that', 110, y + 212);
  }
  x.font = sans(32, 600);
  x.fillText(piece ? 'Source: Hollow Lane Bakery' : 'Source: somebody else', 72, 836);
  x.fillRect(72, 848, x.measureText(piece ? 'Source: Hollow Lane Bakery' : 'Source: somebody else').width, 3);
  return c;
}

export function drawMat() {
  // One tile is one large square of the mat, split into five.
  const s = 512;
  const [c, x] = make(s, s, 1);
  x.fillStyle = '#0d5c46';
  x.fillRect(0, 0, s, s);
  x.fillStyle = 'rgba(255,255,255,.075)';
  for (let i = 1; i < 5; i++) {
    x.fillRect(Math.round((s / 5) * i), 0, 2, s);
    x.fillRect(0, Math.round((s / 5) * i), s, 2);
  }
  x.fillStyle = 'rgba(255,255,255,.2)';
  x.fillRect(0, 0, 3, s);
  x.fillRect(0, 0, s, 3);
  return c;
}
