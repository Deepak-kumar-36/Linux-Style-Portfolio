import { describe, expect, it } from 'vitest';
import { aboutHtml, indexHtml, privacyHtml, robots, siteUrl, sitemap } from '../src/seo/build';

const page = '<head><title>Workstation</title></head><body></body>';

describe('seo', () => {
  it('normalises the site address', () => {
    expect(siteUrl('example.com')).toBe('https://example.com/');
    expect(siteUrl('https://example.com/me/')).toBe('https://example.com/me/');
    expect(siteUrl('')).toBe('');
  });
  it('puts the title, description, structured data and plain content in the page', () => {
    const html = indexHtml(page, 'https://example.com/');
    expect(html).toContain('Linux-Style OS Portfolio</title>');
    expect(html).toContain('<link rel="canonical" href="https://example.com/">');
    expect(html).toContain('<h1>Deepak Kumar</h1>');
    const ld = /ld\+json">(.*?)<\/script>/.exec(html)![1];
    expect(JSON.parse(ld)['@graph'][0].name).toBe('Deepak Kumar');
  });
  it('never invents an address', () => {
    expect(indexHtml(page, '')).not.toMatch(/canonical|og:image/);
    expect(robots('')).not.toContain('Sitemap');
  });
  it('names every outside service on the privacy page', () => {
    for (const s of ['GitHub Pages', 'Spotify', 'jogruber']) expect(privacyHtml()).toContain(s);
  });
  it('lists both pages in the sitemap', () => {
    expect(sitemap('https://example.com/', '2026-12-25').match(/<loc>/g)).toHaveLength(2);
    expect(aboutHtml('https://example.com/')).toContain('href="https://example.com/about.html"');
  });
});
