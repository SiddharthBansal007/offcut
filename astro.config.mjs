import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { loadEnv } from 'vite';

const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
// On Vercel, fall back to the project's production domain. It follows along when a custom domain is added.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = process.env.SITE_URL || env.SITE_URL || (vercel ? `https://${vercel}` : 'https://example.com');
if (site === 'https://example.com') {
  console.warn('\n[offcut] SITE_URL is not set. Canonicals and the sitemap will point at example.com. Set it before you deploy.\n');
}

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  integrations: [sitemap()],
});
