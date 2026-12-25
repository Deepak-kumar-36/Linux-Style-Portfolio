import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { aboutHtml, indexHtml, privacyHtml, robots, siteUrl, sitemap } from './src/seo/build';

// The site's public address. SITE_URL overrides it, e.g. for a test deploy.
const site = siteUrl(process.env.SITE_URL || 'https://thedeepakkumar.xyz/');

const seo = (): Plugin => ({
  name: 'seo',
  transformIndexHtml: (html) => indexHtml(html, site),
  configureServer(server) {
    server.middlewares.use('/about.html', (_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end(aboutHtml(site)); });
    server.middlewares.use('/privacy.html', (_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end(privacyHtml()); });
  },
  generateBundle() {
    const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });
    emit('about.html', aboutHtml(site)); emit('privacy.html', privacyHtml()); emit('robots.txt', robots(site));
    emit('sitemap.xml', sitemap(site, new Date().toISOString().slice(0, 10)));
  },
});

export default defineConfig({
  base: './',
  plugins: [seo()],
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/**/*.test.ts'] },
});
