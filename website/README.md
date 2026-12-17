# VibeCheck Website

Live at **https://vibecheck-mac.vercel.app/** (changelog at **https://vibecheck-mac.vercel.app/changelog**).

Zero-dependency pure HTML + CSS landing page and auto-updating `/changelog` for VibeCheck, combining Apple Liquid Glass materiality with Raycast-style obsidian precision and built for Vercel.

## Local Development

From `website/`:

```bash
node scripts/dev.mjs
```

Open `http://127.0.0.1:4321/` (homepage) and `http://127.0.0.1:4321/changelog`. The dev server automatically rebuilds whenever `website/src/`, `../README.md`, or `../Resources/Info.plist` changes.

To produce a clean production build into `website/dist/`:

```bash
node scripts/build.mjs
```

## How Auto-Updates Work

Every build (`node scripts/build.mjs`) automatically syncs the site with the main macOS app repository:

1. **Version & App Metadata (`../Resources/Info.plist`):** Reads `CFBundleShortVersionString`, `CFBundleVersion`, `LSMinimumSystemVersion`, and `VCUpdateRepository`.
2. **Features, Modules & FAQ (`../README.md`):** Extracts the 6 groups in **All features at a glance**, the 11 rows in **Modules**, and the **FAQ** `<details>` entries so new documented features flow directly onto the site.
3. **Screenshots & Brand Art (`../branding/` & `../docs/screenshots/`):** Copies the latest PNG/SVG/MP4 assets into `website/dist/assets/` during build without duplicating binary files in git.
4. **GitHub Releases & Stars (`saroj-shahi/vibecheck`):** Pulls live GitHub star counts and release notes at build time (plus a 30-minute client-side refresh) for **What’s new** and `/changelog`.

## Deploying on Vercel

1. Import this repository in Vercel.
2. Set **Root Directory** to `website`.
3. Keep **"Include files outside the root directory"** enabled (default on Vercel) so `scripts/build.mjs` can read `../Resources/Info.plist`, `../README.md`, `../branding/`, and `../docs/screenshots/`.
4. Vercel reads `website/vercel.json` automatically (`installCommand` no-op, `buildCommand: node scripts/build.mjs`, `outputDirectory: dist`).
5. *(Optional)* Add a **Vercel Deploy Hook** URL as the GitHub repository secret `VERCEL_DEPLOY_HOOK_URL` so `.github/workflows/deploy-website.yml` triggers a fresh build whenever you publish a new GitHub Release via `scripts/release.sh --publish`.
6. *(Optional)* Set `GITHUB_TOKEN` in Vercel Environment Variables if you want higher GitHub API rate limits during builds.
