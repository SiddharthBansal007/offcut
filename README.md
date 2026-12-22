# Offcut

A website about AI search visibility (SEO and AEO). Built with Astro and three.js, and output as static HTML.

## Run it

    npm install
    npm run dev

## Before you publish

1. Copy `.env.example` to `.env` and set `SITE_URL` to your real domain. Canonicals, the sitemap, robots.txt, llms.txt and structured data all use it.
2. Check that the Offcut name is free to use: domain, trademark and social handles.
3. Run `npm run build`, then `npm run check:seo`.
4. Upload `dist/` to any static host. No server is needed.
5. Verify the site in Google Search Console and Bing Webmaster Tools, and submit `/sitemap-index.xml`.

## Where things are

- `src/pages/` holds the homepage, three guides, robots.txt and llms.txt
- `src/data/` holds the site details, sources and crawler list. Update `updated` when you recheck the facts.
- `src/scripts/scene.js` is the 3D cutting mat, and `sheet.js` draws the example page
- `src/scripts/tools.js` is the page checker and the robots.txt builder
- `scripts/og.html` is the source of the share image, captured at 1200x630 to `public/og.png`

## Credits

Design guidance came from [Impeccable](https://github.com/pbakaus/impeccable) (Apache 2.0) and [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0). No code from either is included.

## Before launch

The product is not built yet, so the copy says "will" and the board is labelled as a preview. When it launches, update `index.astro`, `platform.astro`, `Board.astro` and `llms.txt.js`, and add `SoftwareApplication` structured data to the homepage.

The waitlist form is hosted by Tally and embedded in `src/pages/waitlist.astro`. Edit its questions and read sign-ups in the Tally dashboard.
