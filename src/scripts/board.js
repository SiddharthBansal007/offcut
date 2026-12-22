import { WEEKS, engines, label, nextFix, questions, quotedAt, rivalFor, shares, status, total, you } from '../data/board.js';

document.querySelectorAll('[data-board]').forEach((board) => {
  const $ = (s) => board.querySelector(s);
  const range = $('[data-week]');
  const play = $('[data-play]');
  const svg = $('[data-line]');
  const tags = [...board.querySelectorAll('.tag')];
  const shareRows = [...board.querySelectorAll('[data-share]')];
  let week = +range.value;
  let picked = [0, 0];
  let timer = 0;

  function showCutting() {
    const [qi, ei] = picked;
    const q = questions[qi];
    const st = status(q.at[ei], week);
    const engine = document.createElement('span');
    engine.textContent = engines[ei];
    $('[data-cut-head]').replaceChildren(`${q.q} `, engine);
    $('[data-cut-text]').textContent = st === 'quoted' ? q.yours : q.theirs;
    $('[data-cut-src]').textContent = st === 'quoted' ? `Source: ${you}`
      : `Source: ${rivalFor(qi, ei)}. ${st === 'mentioned' ? 'You are named, but not quoted.' : 'You are not in this answer.'}`;
    $('[data-cutting]').dataset.state = st;
  }

  function render() {
    range.value = week;
    range.setAttribute('aria-valuetext', `Week ${week}, ${quotedAt(week)} of ${total} answers quote you`);
    $('[data-week-label]').textContent = `Week ${week}`;
    tags.forEach((t) => {
      const st = status(questions[t.dataset.q].at[t.dataset.e], week);
      if (t.textContent !== label[st]) {
        t.textContent = label[st];
        t.className = `tag ${st}`;
      }
    });
    $('[data-count]').textContent = quotedAt(week);
    const dot = $('[data-dot]');
    dot.setAttribute('cx', 10 + ((week - 1) / (WEEKS - 1)) * 300);
    dot.setAttribute('cy', 108 - (quotedAt(week) / total) * 96);
    const s = shares(week);
    shareRows.forEach((r) => {
      const v = s[r.dataset.share];
      r.querySelector('b').textContent = v;
      r.querySelector('i').style.setProperty('--v', v / total);
    });
    const n = nextFix(week);
    const strong = document.createElement('strong');
    strong.textContent = n.q;
    $('[data-next]').replaceChildren(strong, ` ${n.lost} of ${engines.length} engines quote someone else.`);
    board.querySelectorAll('[data-fix]').forEach((li) => li.classList.toggle('todo', +li.dataset.fix > week));
    showCutting();
  }

  const stop = () => {
    clearInterval(timer);
    timer = 0;
    play.textContent = 'Play eight weeks';
  };
  const set = (w) => { if (w !== week) { week = w; render(); } };

  range.addEventListener('input', () => { stop(); set(+range.value); });
  tags.forEach((t) => t.addEventListener('click', () => {
    tags.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
    picked = [+t.dataset.q, +t.dataset.e];
    showCutting();
  }));
  play.addEventListener('click', () => {
    if (timer) return stop();
    play.textContent = 'Pause';
    set(1);
    timer = setInterval(() => (week < WEEKS ? set(week + 1) : stop()), 900);
  });
  // Moving across the line reads out that week.
  svg.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 320;
    stop();
    set(Math.min(WEEKS, Math.max(1, Math.round(((x - 10) / 300) * (WEEKS - 1)) + 1)));
  });
  render();
});
