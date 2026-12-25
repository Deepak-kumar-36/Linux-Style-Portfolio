<div align="center">

# Workstation

**A portfolio you can use like a computer: a Linux-style desktop running on a laptop inside a 3D room.**

[**Visit thedeepakkumar.xyz**](https://thedeepakkumar.xyz/)

![Version](https://img.shields.io/badge/version-1.52.0-88c0d0)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.128-000000?logo=threedotjs&logoColor=white)

<img src="public/og.png" alt="Deepak Kumar, Linux-style OS Portfolio" width="800">

</div>

## About

Workstation is the personal portfolio of **Deepak Kumar**, a Computer Science undergraduate at CGC University, Mohali. Instead of a scrolling page, visitors sit down at a desk, unlock a laptop and explore projects, skills and experience as apps.

## Features

- **3D room** with a laptop, desk props and a first-person sit-down intro
- **Desktop environment** with a lock screen, top bar, dock, app grid and movable windows
- **Terminal and file system** with commands such as `ls`, `cd`, `cp` and `mv`
- **Portfolio apps** for About, Projects, Skills, Experience, Education, Achievements, Contact and Resume
- **Spotify app** with playlists, plus links you add yourself (saved in your browser)
- **GitHub heatmap** that loads live data and falls back to a saved snapshot
- **Phone layout** for small screens
- **SEO and accessibility**: generated metadata, sitemap, text-only About page, privacy page and a 404 page

## Wallpapers

| Nord Window (default) | Glitch | Ristretto |
|:---:|:---:|:---:|
| <img src="public/wallpapers/nord.jpg" alt="Nord wallpaper" width="260"> | <img src="public/wallpapers/glitch.jpg" alt="Glitch wallpaper" width="260"> | <img src="public/wallpapers/ristretto.jpg" alt="Ristretto wallpaper" width="260"> |

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Alt + D` | Search apps |
| `Alt + Enter` | Terminal |
| `Alt + E` | Files |
| `Alt + H` | All shortcuts |
| `Alt + A` | About |
| `Alt + B` | Projects |
| `Alt + K` | Skills |
| `Alt + X` / `Alt + Shift + X` | Experience / Education |
| `Alt + Z` | Achievements |
| `Alt + M` | Contact |
| `Alt + V` | Resume |
| `Alt + U` | Spotify |
| `Alt + W` / `Alt + Shift + W` | Wallpapers / Back to the 3D room |
| `Alt + N` | Notifications |
| `Alt + P` | Quick settings |
| `Alt + F` | Maximise or restore |
| `Alt + Q` | Close window |

## Featured projects

| Project | Description | Links |
|---|---|---|
| **VERTA** | Turns 2D floor plans into interactive 3D building models | [Code](https://github.com/Deepak-kumar-36/Verta) |
| **TriNetra** | Emergency response and coordination system | [Code](https://github.com/Deepak-kumar-36/Trinetra) |
| **Kisan Sahayak** | Hindi-first AI voice assistant for farmers (in development) | |
| **RAILMIND** | Railway intelligence platform | [Demo](https://rail--mind.vercel.app) |
| **Zommy** | 2D co-op zombie survival game (in development) | |

## Tech stack

- **Language:** TypeScript
- **3D:** Three.js
- **Build:** Vite
- **Tests:** Vitest
- **Font:** JetBrains Mono
- **Hosting:** GitHub Pages with GitHub Actions

## Getting started

You need Node.js (the deploy workflow uses version 22).

```bash
git clone https://github.com/Deepak-kumar-36/<repo-name>.git
cd <repo-name>
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm test` | Runs the tests |
| `npm run typecheck` | Checks types |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run fetch:github` | Refreshes the heatmap snapshot |

## Project structure

```
├── .github/workflows/   Deploy and daily heatmap refresh
├── public/              Models, wallpapers, resume, photo
├── scripts/             GitHub data fetcher
├── src/
│   ├── content/         Profile, projects, skills and more (JSON)
│   ├── desktop/         Window manager, apps, terminal, lock screen
│   ├── scene/           3D room and laptop
│   ├── seo/             Build-time SEO pages
│   └── styles/          CSS
└── tests/
```

## Make it your own

1. Edit the JSON files in `src/content/`.
2. Replace `public/profile.jpg`, `public/resume.pdf` and `public/og.png`.
3. Set your address in `vite.config.ts`, or build with `SITE_URL=... npm run build`.

## Deployment

A push to `main` tests, builds and publishes the site. In the repository, set **Settings → Pages → Source** to **GitHub Actions** and add your custom domain there.

## Credits

Headphones, pen cups and desk lamp models are by Innerscene Corp (CC0).

## Contact

[Email](mailto:deepakkumarsaha37@gmail.com) · [LinkedIn](https://linkedin.com/in/deepak---kumar) · [GitHub](https://github.com/Deepak-kumar-36) · [Instagram](https://www.instagram.com/deepak__36___)
