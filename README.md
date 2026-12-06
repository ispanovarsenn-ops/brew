# Brew

A PWA brewing companion for coffee and tea: a real-time 3D glass stage, step-by-step timer, ratio scaling and a taste journal.
Opens from a link, installs to the home screen and works offline. No build step.

**Live:** https://ispanovarsenn-ops.github.io/brew/

<p>
  <img src="screenshots/02-home-v60.jpg" width="200">
  <img src="screenshots/04-timer-v60.jpg" width="200">
  <img src="screenshots/05-rate-cup.jpg" width="200">
</p>

## Run locally

```bash
node serve.mjs
```

Open http://localhost:5173.

## Deploy

It's a static site, so any host works (GitHub Pages, Netlify, Vercel, Cloudflare Pages).
HTTPS is required for the service worker and home-screen install.

After changing files, bump `VERSION` in `sw.js` so users get the new cache.

## Structure

- `index.html` — shell, import map, tab bar
- `scene.js` — Three.js stage: physically based glass vessels, liquid, pour stream, steam, refracted title
- `app.js` — router, screens, timer, journal
- `data.js` — brew methods and recipes
- `styles.css` — design tokens and frosted-glass UI
- `vendor/three/` — local copy of three.js (r165) so the app works offline
- `sw.js`, `manifest.webmanifest`, `icons/` — PWA
