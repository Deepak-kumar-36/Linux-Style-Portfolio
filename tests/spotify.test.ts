import { describe, expect, it } from 'vitest';
import list from '../src/content/spotify.json';
import { embedUrl } from '../src/desktop/apps-music';

describe('spotify', () => {
  it('turns playlist links into embeds and rejects everything else', () => {
    for (const p of list) expect(embedUrl(p.url), p.name).toMatch(/\/embed\/playlist\//);
    expect(embedUrl('https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn?si=abc')).not.toBeNull();
    expect(embedUrl('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT')).toMatch(/\/embed\/track\//);
    expect(embedUrl('https://open.spotify.com/user/abc')).toBeNull();
    expect(embedUrl('https://evil.example/playlist/37i9dQZF1DWWQRwui0ExPn')).toBeNull();
  });
});
