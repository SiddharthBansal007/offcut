export const name = 'Offcut';
export const updated = '2026-12-22';
export const updatedLabel = '22 December 2026';

export const guides = [
  {
    path: '/guides/what-is-aeo/',
    title: 'What is AEO, and is it different from SEO?',
    short: 'What AEO means',
    summary: 'The three acronyms, what Google says about them, and where the work really differs.',
  },
  {
    path: '/guides/ai-crawlers/',
    title: 'AI crawlers: which bots to allow in robots.txt',
    short: 'Which AI crawlers to allow',
    summary: 'Thirteen crawlers and tokens sorted by what they do: search, training, or fetching for one person.',
  },
  {
    path: '/guides/get-cited/',
    title: 'How to get a page cited in AI search',
    short: 'How to get a page cited',
    summary: 'A working order for one page, from access to wording to measurement.',
  },
];

export const sources = {
  google: ['Google Search Central, optimizing for generative AI features', 'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide'],
  googleUpdates: ['Google Search Central, documentation updates', 'https://developers.google.com/search/updates'],
  googleCrawlers: ['Google, common crawlers', 'https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers'],
  openai: ['OpenAI, overview of crawlers', 'https://developers.openai.com/api/docs/bots'],
  anthropic: ['Anthropic, web crawling and how to block it', 'https://support.claude.com/en/articles/8896518'],
  perplexity: ['Perplexity, crawlers', 'https://docs.perplexity.ai/guides/bots'],
  geo: ['Aggarwal et al., GEO: Generative Engine Optimization, KDD 2024', 'https://arxiv.org/abs/2311.09735'],
  vercel: ['Vercel and MERJ, The rise of the AI crawler, December 2024', 'https://vercel.com/blog/the-rise-of-the-ai-crawler'],
};
