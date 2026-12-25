# Linux Style Portfolio

[**Explore the live portfolio**](https://thedeepakkumar.xyz/)

A personal portfolio built with TypeScript, Three.js and Vite. Take a seat in a 3D room, open the laptop and explore a Linux-style desktop. Browse projects and experience in About Me, or open the terminal to explore the virtual file system.

## Wallpaper previews

| Nord Window (default) | Ristretto City | Glitch |
|:---:|:---:|:---:|
| <img src="public/wallpapers/nord.jpg" alt="Nord Window wallpaper" width="260"> | <img src="public/wallpapers/ristretto.jpg" alt="Ristretto City wallpaper" width="260"> | <img src="public/wallpapers/glitch.jpg" alt="Glitch wallpaper" width="260"> |

## Features

- **3D room** — A first-person sit-down introduction, a laptop and detailed desk props.
- **Desktop** — A lock screen, top bar, dock, app grid, movable windows and a phone layout for small screens.
- **Portfolio** — About, Projects, Skills, Experience, Education, Achievements, Contact and Resume.
- **Terminal and Files** — Explore a shared virtual file system through commands or the file manager.
- **Spotify** — Add links to your favourite playlists, albums or tracks.
- **GitHub activity** — View a live contribution heatmap with a saved snapshot for offline use.
- **Desktop controls** — Change wallpapers, use keyboard shortcuts, check notifications and open quick settings.
- **Site pages** — Generated SEO metadata, a sitemap, a text-only version, a privacy page and a custom 404 page.

## Running locally

Use Node.js 22 to match the deployment environment. Clone this repository, open the project folder in a terminal and run the following commands.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. The page updates as you edit the source files.

| Command | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Check types and build the site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the test suite |
| `npm run typecheck` | Check TypeScript types without building |
| `npm run fetch:github` | Save a fresh GitHub contribution snapshot |

## Customising

| What to change | Where to edit |
|---|---|
| Portfolio content | Edit the JSON files in `src/content/`. |
| Photo, resume and link preview | Replace `public/profile.jpg`, `public/resume.pdf` and `public/og.png`. |
| Spotify links | Edit `src/content/spotify.json`. |
| GitHub heatmap | Set `githubUser` in `src/content/profile.json`, then run `npm run fetch:github`. |
| Wallpapers | Add images to `public/wallpapers/` and register them in `public/wallpapers/wallpapers.json`. |
| Keyboard shortcuts | Edit `src/desktop/shortcuts.ts`. |
| Site URL | Update `vite.config.ts` or set `SITE_URL` when building. |

To build for a different domain in a POSIX shell, replace the example URL below with your own.

```bash
SITE_URL=https://example.com npm run build
```

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Alt + D` | Search apps |
| `Alt + Enter` | Open Terminal |
| `Alt + E` | Open Files |
| `Alt + H` | Show all shortcuts |
| `Alt + W` | Open Wallpapers |
| `Alt + N` | Show notifications |
| `Alt + P` | Open quick settings |
| `Alt + F` | Maximise or restore the active window |
| `Alt + Q` | Close the active window |
| `Alt + Shift + W` | Return to the 3D room |

## Project structure

```text
├── .github/workflows/   Deployment and daily heatmap refresh
├── public/              Models, wallpapers and static files
├── scripts/             GitHub data fetcher
├── src/
│   ├── content/         Editable portfolio data
│   ├── desktop/         Window manager, apps and terminal
│   ├── scene/           3D room and laptop
│   ├── seo/             Build-time SEO pages
│   └── styles/          CSS
└── tests/               Automated tests
```

## Deployment

The GitHub Actions workflow tests, builds and publishes the site to GitHub Pages on pushes to `main`.

1. Open **Settings → Pages** in your repository.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. If you use a custom domain, add it in Pages settings and update the site URL used by the build.

## Contributing

1. Fork the repository and clone your fork.
2. Create a branch with `git checkout -b feature/my-feature`.
3. Make your changes and run `npm test` and `npm run build`.
4. Commit your changes with `git commit -m "Add my feature"`.
5. Push the branch with `git push origin feature/my-feature`.
6. Open a pull request describing your changes.

## Credits

### 3D models

| Desk prop | Original model | Source | Licence |
|---|---|---|---|
| Headphones | [Monitor Cans — Studio Headphones](https://www.innerscene.com/tools/library/3d-parts/monitor-cans-studio-headphones-215d0bbe) | Innerscene Corp | CC0 1.0 |
| Pen cups | [Hexagonal Desk Tidy Pen Cup Set](https://www.innerscene.com/tools/library/3d-parts/printable-hexagonal-desk-tidy-pen-cup-set-of-3-477ba1fe) | Innerscene Corp | CC0 1.0 |
| Desk lamp | [Balance — Articulated Task Lamp](https://www.innerscene.com/tools/library/3d-parts/balance-articulated-task-lamp-07158a25) | Innerscene Corp | CC0 1.0 |
| Mechanical keyboard | [Key Grid — Mechanical Keyboard](https://www.innerscene.com/tools/library/3d-parts/key-grid-mechanical-keyboard-8503e99e) | Innerscene Corp | CC0 1.0 |
| Stack of books | [Stack of Books](https://mint.gg/free-3d-models/stack-of-books) | Mint | CC0 1.0 |

The [CC0 1.0 dedication](https://creativecommons.org/publicdomain/zero/1.0/) applies to the models listed above. The source links credit their creators and make the original assets easy to find.

### Wallpapers

| Wallpaper | Source |
|---|---|
| Nord Window | [Omarchy theme backgrounds](https://github.com/omacom/omarchy-themes-backgrounds) |
| Ristretto City | [Omarchy theme backgrounds](https://github.com/omacom/omarchy-themes-backgrounds) |
| Glitch | [Wallhaven e7jlrk](https://wallhaven.cc/w/e7jlrk) |

Wallpapers belong to their original creators.

### Icons, fonts and libraries

- [Simple Icons](https://simpleicons.org/) — Spotify symbol (CC0)
- [JetBrains Mono](https://www.jetbrains.com/lp/mono/) — Monospaced typeface
- [Three.js](https://threejs.org/) — 3D rendering
- [TypeScript](https://www.typescriptlang.org/) — Application development
- [Vite](https://vite.dev/) — Development server and production builds

Brand names and logos belong to their respective owners.
