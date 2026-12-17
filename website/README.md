# VibeCheck Website

Live at **https://vibecheck-mac.vercel.app/** (guide at **/guide**, changelog at **/changelog**).

Built with **Vite + React 19 + TypeScript + Tailwind CSS v4 + Framer Motion + Lucide**, crafted in Apple's Liquid Glass design language with dual **Obsidian Dark** and **Alabaster Light** themes and automatic repo data synchronization.

## Local Development

From `website/`:

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:4321/`, `http://127.0.0.1:4321/guide`, and `http://127.0.0.1:4321/changelog`. A custom Vite watcher automatically re-runs `scripts/sync-data.mjs` whenever `../README.md` or `../Resources/Info.plist` changes.

To type-check and produce a production build in `website/dist/`:

```bash
npm run check
npm run build
```

## How Auto-Updates Work

Every `npm run sync` / `npm run dev` / `npm run build` runs `scripts/sync-data.mjs`, syncing directly from the macOS app repository:

1. **Version & App Metadata (`../Resources/Info.plist`):** Reads `CFBundleShortVersionString`, `CFBundleVersion`, `LSMinimumSystemVersion`, and `VCUpdateRepository`.
2. **Features, Modules & FAQ (`../README.md`):** Extracts the 6 groups in **All features at a glance**, the 11 rows in **Modules**, and the **FAQ** `<details>` entries.
3. **Screenshots & Brand Art (`../branding/` & `../docs/screenshots/`):** Copies the latest PNG/SVG/MP4 assets into `website/public/assets/` (gitignored) without duplicating binaries in git.
4. **GitHub Releases & Stars (`saroj-shahi/vibecheck`):** Pulls live star counts and release notes at build time (4s timeout with graceful offline fallback) plus a 30-minute client-side refresh for the navbar badge and `/changelog`.
5. **Generated Artifacts:** Writes `src/generated/site-data.json`, `public/meta.json`, and `public/releases.json`.

## Deploying on Vercel

1. Import this repository in Vercel with **Root Directory** set to `website`.
2. Keep **"Include files outside the root directory"** enabled (Vercel default) so `scripts/sync-data.mjs` can read `../Resources/Info.plist`, `../README.md`, `../branding/`, and `../docs/screenshots/`.
3. Vercel reads `website/vercel.json` automatically (`buildCommand: npm run build`, `outputDirectory: dist`, `cleanUrls: true`, immutable `/assets/*` cache headers).
4. *(Optional)* Set `GITHUB_TOKEN` in Vercel Environment Variables for higher GitHub API rate limits during builds.
