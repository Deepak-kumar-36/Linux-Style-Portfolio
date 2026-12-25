import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { aboutHtml, indexHtml, robots, siteUrl, sitemap } from './src/seo/build';

// The public address: SITE_URL wins; Vercel and Netlify provide theirs on their own.
const site = siteUrl(process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.URL || '');

const seo = (): Plugin => ({
  name: 'seo',
  transformIndexHtml: (html) => indexHtml(html, site),
  configureServer(server) {
    server.middlewares.use('/about.html', (_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end(aboutHtml(site)); });
  },
  generateBundle() {
    const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });
    emit('about.html', aboutHtml(site)); emit('robots.txt', robots(site));
    if (site) emit('sitemap.xml', sitemap(site, new Date().toISOString().slice(0, 10)));
    else this.warn('No SITE_URL: sitemap, canonical link and preview image tags were left out.');
  },
});

export default defineConfig({
  base: './',
  plugins: [seo()],
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});
