# Workstation

A portfolio built as a desktop inside a 3D laptop room. Vite + TypeScript, runs offline (except Spotify).

    npm install
    npm run dev
    npm test
    npm run build

Your details live in `src/content/`. Put `resume.pdf` and `profile.jpg` in `public/`. The Spotify playlists are in `src/content/spotify.json`. Keyboard shortcuts are in `src/desktop/shortcuts.ts`.

## SEO

Titles, descriptions, structured data, `about.html`, `robots.txt` and `sitemap.xml` are generated at build time from `src/content/` (see `src/seo/build.ts`).

Set your public address so the canonical link, preview image and sitemap are included: `SITE_URL=https://your-domain npm run build`. Vercel and Netlify supply their address automatically.

After deploying: add the site to Google Search Console and Bing Webmaster Tools, submit `sitemap.xml`, and link to the site from your GitHub and LinkedIn profiles.

`public/og.png` is the link preview image.
