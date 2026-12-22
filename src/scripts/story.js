import { QUESTIONS, drawArticle } from './sheet.js';

const story = document.querySelector('[data-story]');
const canvas = story.querySelector('canvas');
const steps = [...story.querySelectorAll('[data-step]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene = null;

// Scroll position to a 0-5 story position. Each step holds still while you read it.
function progress() {
  const mid = innerHeight / 2;
  const centers = steps.map((s) => {
    const r = s.getBoundingClientRect();
    return r.top + r.height / 2;
  });
  if (centers[0] >= mid) return 0;
  for (let i = 0; i < centers.length - 1; i++) {
    if (centers[i + 1] > mid) {
      const t = (mid - centers[i]) / (centers[i + 1] - centers[i]);
      const u = Math.min(1, Math.max(0, (t - 0.16) / 0.62));
      return i + u;
    }
  }
  return steps.length - 1;
}

function fallback() {
  // No WebGL: show the same example page as a flat sheet.
  const flat = drawArticle(1);
  flat.className = 'flat-sheet';
  canvas.replaceWith(flat);
}

async function start() {
  try {
    const [{ createScene }] = await Promise.all([
      import('./scene.js'),
      document.fonts.load('800 100px "Sofia Sans Extra Condensed Variable"'),
      document.fonts.load('400 30px "Source Serif 4 Variable"'),
      document.fonts.load('500 30px "Schibsted Grotesk Variable"'),
    ]);
    scene = createScene(canvas, { reduced });
    scene.jump(progress());
    canvas.classList.add('ready');
  } catch (err) {
    console.warn('3D view unavailable, showing the flat page instead.', err);
    fallback();
  }
}

addEventListener('scroll', () => scene?.setProgress(progress()), { passive: true });
addEventListener('resize', () => scene?.setProgress(progress()), { passive: true });
if (document.readyState === 'complete') start();
else addEventListener('load', start, { once: true });

story.querySelectorAll('input[name="access"]').forEach((el) =>
  el.addEventListener('change', () => {
    const blocked = el.value === 'blocked';
    scene?.setBlocked(blocked);
    story.querySelector('[data-access-note]').textContent = blocked
      ? 'Turned away at the door. The page goes face down and nothing after this step happens.'
      : 'The crawler can fetch the page, so everything after this step is possible.';
  }),
);

const outcome = {
  counter: ['“On the counter” answers it in one sentence, so that passage rises.', 'The passage gives the number and the condition in one sentence, so it can be quoted whole.'],
  freezer: ['“In the freezer” opens with the instruction, so that passage rises.', 'The passage opens with what to do and how long it lasts, so it can be quoted whole.'],
  price: ['Nothing on the page mentions price, so nothing rises.', 'The page never says what a loaf costs, so another bakery gets the quote and the link.'],
};
story.querySelectorAll('input[name="question"]').forEach((el) =>
  el.addEventListener('change', () => {
    if (!QUESTIONS[el.value]) return;
    scene?.setQuestion(el.value);
    story.querySelector('[data-match-note]').textContent = outcome[el.value][0];
    story.querySelector('[data-quote-note]').textContent = outcome[el.value][1];
  }),
);

// Browsers restore radio choices on reload, so replay whatever is selected.
story.querySelectorAll('input:checked').forEach((el) => {
  if (!el.defaultChecked) addEventListener('load', () => setTimeout(() => el.dispatchEvent(new Event('change')), 600), { once: true });
});
