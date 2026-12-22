// job: search = decides whether you can be quoted, training = model training, user = fetches because a person asked
export const crawlers = [
  { ua: 'OAI-SearchBot', who: 'OpenAI', job: 'search', note: 'Surfaces sites in ChatGPT search. Opt out and you are not shown in its search answers.' },
  { ua: 'Claude-SearchBot', who: 'Anthropic', job: 'search', note: 'Indexes pages to improve search results in Claude.' },
  { ua: 'PerplexityBot', who: 'Perplexity', job: 'search', note: 'Surfaces and links sites in Perplexity. Not used to train foundation models.' },
  { ua: 'Googlebot', who: 'Google', job: 'search', note: 'Builds the Search index that AI Overviews and AI Mode draw on.' },
  { ua: 'Bingbot', who: 'Microsoft', job: 'search', note: 'Builds the Bing index that Copilot answers draw on.' },
  { ua: 'GPTBot', who: 'OpenAI', job: 'training', note: 'Collects content that may train OpenAI models.' },
  { ua: 'ClaudeBot', who: 'Anthropic', job: 'training', note: 'Collects public content that may train Claude models.' },
  { ua: 'Google-Extended', who: 'Google', job: 'training', note: 'A robots.txt token, not a separate crawler. Controls Gemini use, not Google Search.' },
  { ua: 'Applebot-Extended', who: 'Apple', job: 'training', note: 'A token that controls whether Applebot content trains Apple models.' },
  { ua: 'CCBot', who: 'Common Crawl', job: 'training', note: 'Builds an open web archive that many models have trained on.' },
  { ua: 'ChatGPT-User', who: 'OpenAI', job: 'user', note: 'Visits a page when someone asks ChatGPT about it. robots.txt rules may not apply.' },
  { ua: 'Claude-User', who: 'Anthropic', job: 'user', note: 'Visits a page when someone asks Claude a question that needs it.' },
  { ua: 'Perplexity-User', who: 'Perplexity', job: 'user', note: 'Visits a page for a person. Generally ignores robots.txt.' },
];
export const jobs = {
  search: 'Search',
  training: 'Training',
  user: 'On request',
};
