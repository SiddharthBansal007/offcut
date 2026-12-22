// Sample data for the product board. Hollow Lane Bakery and its rivals are invented.
// Every number shown on the board is counted from this file.
export const WEEKS = 8;
export const engines = ['ChatGPT', 'AI Overviews', 'Perplexity', 'Claude', 'Copilot'];
export const you = 'Hollow Lane Bakery';
export const rivals = ['Crumb & Co', 'The Daily Loaf', 'Northfield Flour'];

// Per engine: [week you are first mentioned, week you are first quoted]. 9 means not yet.
export const questions = [
  { q: 'How long does sourdough last?', at: [[1, 3], [1, 4], [1, 1], [2, 3], [3, 5]],
    yours: 'A whole sourdough loaf keeps for four to five days at room temperature.', theirs: 'Sourdough usually stays good for a few days if you store it well.' },
  { q: 'Can I freeze sourdough?', at: [[1, 1], [2, 4], [1, 1], [1, 3], [4, 5]],
    yours: 'Slice the loaf first, then freeze it for up to three months.', theirs: 'Most breads can be frozen, and sourdough is no exception.' },
  { q: 'How do I refresh a stale loaf?', at: [[1, 4], [3, 6], [1, 3], [2, 4], [9, 9]],
    yours: 'Run the crust under water for a second, then bake it for ten minutes.', theirs: 'Warm the bread in the oven until the crust is crisp again.' },
  { q: 'What does a sourdough loaf cost?', at: [[5, 6], [5, 7], [5, 5], [6, 7], [6, 9]],
    yours: 'Our plain sourdough loaf is priced on this page and checked monthly.', theirs: 'Expect to pay more for sourdough than for a standard loaf.' },
  { q: 'Which bakery runs beginner classes?', at: [[2, 7], [6, 8], [3, 6], [7, 8], [8, 9]],
    yours: 'Hollow Lane Bakery runs a beginner sourdough class on Saturdays.', theirs: 'Several local bakeries offer weekend bread classes.' },
  { q: 'Is rye better for toast?', at: [[4, 9], [9, 9], [3, 8], [9, 9], [9, 9]],
    yours: 'Rye toasts darker and firmer than white sourdough because it holds more water.', theirs: 'Rye makes a dense, flavourful slice of toast.' },
];

export const fixes = [
  { week: 3, title: 'Moved the answer to the first line', note: 'Storage page' },
  { week: 5, title: 'Put prices in the HTML', note: 'They only loaded with JavaScript' },
  { week: 7, title: 'Gave classes their own page', note: 'It was one line in the footer' },
];

export const status = (cell, week) => (week >= cell[1] ? 'quoted' : week >= cell[0] ? 'mentioned' : 'absent');
export const label = { quoted: 'Quoted', mentioned: 'Mentioned', absent: 'Absent' };
export const rivalFor = (qi, ei) => rivals[(qi * 2 + ei) % rivals.length];
export const total = questions.length * engines.length;
export const quotedAt = (week) => questions.reduce((n, q) => n + q.at.filter((c) => status(c, week) === 'quoted').length, 0);
export function shares(week) {
  const n = Object.fromEntries([you, ...rivals].map((r) => [r, 0]));
  questions.forEach((q, qi) => q.at.forEach((c, ei) => { n[status(c, week) === 'quoted' ? you : rivalFor(qi, ei)]++; }));
  return n;
}
// Question with the most answers still going to someone else.
export function nextFix(week) {
  return questions
    .map((q) => ({ q: q.q, lost: q.at.filter((c) => status(c, week) !== 'quoted').length }))
    .sort((a, b) => b.lost - a.lost)[0];
}
