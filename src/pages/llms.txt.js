import { guides, name } from '../data/site.js';
// Google ignores this file. It is here for other tools that choose to read it.
export const GET = ({ site }) => {
  const abs = (p) => new URL(p, site).href;
  return new Response([
    `# ${name}`, '',
    '> A platform in development that will track where AI search quotes a brand, who it quotes instead, and what to fix. The free browser tools and guides are available now.', '',
    '## Product', '',
    `- [Platform](${abs('/platform/')}): a preview of what is being built`,
    `- [Waitlist](${abs('/waitlist/')}): get an email when it can be tried`, '',
    '## Tools', '',
    `- [Page checker](${abs('/tools/page-checker/')}): paste page source to see what a crawler can read and how each passage opens`,
    `- [robots.txt builder](${abs('/tools/robots-txt/')}): choose which AI crawlers to allow`, '',
    '## Guides', '',
    ...guides.map((g) => `- [${g.title}](${abs(g.path)}): ${g.summary}`), '',
  ].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
