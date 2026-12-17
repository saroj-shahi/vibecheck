# VibeCheck for Raycast

See how your Mac is doing (`vibing`, `mid`, or `cooked`), inspect live system readings and culprit apps, and check AI agent limits directly from Raycast—without opening the VibeCheck deck.

This extension reads VibeCheck's bundled `vibecheck` CLI (`vibecheck status --json`). It checks `/Applications/VibeCheck.app/Contents/Helpers/vibecheck`, then `~/Applications/VibeCheck.app/Contents/Helpers/vibecheck`, and finally `vibecheck` on your `PATH`.

---

## Prerequisites

1. **VibeCheck installed and running**: Install VibeCheck (via Homebrew or `scripts/install.sh`) into `/Applications/VibeCheck.app` (or `~/Applications/VibeCheck.app`) and open it at least once so it writes `~/Library/Application Support/VibeCheck/status.json`.
2. **Raycast installed & signed in**: Raycast requires you to be signed in (a free Raycast account works) to load local/development extensions.
3. **Node.js 22+ and npm**: Check with `node -v && npm -v` (install via `brew install node` if needed).

---

## Step-by-Step Setup

### 1. Verify the bundled `vibecheck` CLI works

Run this in Terminal:

```bash
/Applications/VibeCheck.app/Contents/Helpers/vibecheck status --json
```

You should see a JSON object containing `"vibe"`, `"verdict"`, `"cpu"`, `"topMemory"`, etc. If it prints `"VibeCheck isn't running (no status yet)."` (exit code 3), open VibeCheck from `/Applications` and wait ~2 seconds.

### 2. Get the extension folder

If you haven't cloned the repo yet:

```bash
git clone https://github.com/saroj-shahi/vibecheck.git
cd vibecheck/integrations/raycast
```

Or if you already have the repo locally, `cd integrations/raycast`.

### 3. Install dependencies

```bash
npm install
```

### 4. Load the extension into Raycast

Choose either method:

- **Option A — Quickest (`npm run dev`, stays installed after stopping):**
  ```bash
  npm run dev
  ```
  Raycast will open (or prompt to connect the CLI) and import the **VibeCheck** extension automatically. Once **Mac Vibe**, **Vibe in Menu Bar**, and **Culprits** appear in Raycast, you can press `Ctrl+C` in Terminal—the extension remains available in Raycast.

- **Option B — Manual import (`npm run build`):**
  ```bash
  npm run build
  ```
  Then open Raycast, search for **Import Extension**, press `↩`, and select the `integrations/raycast` folder.

### 5. Try the commands in Raycast

Open Raycast (`⌘Space` or your Raycast hotkey) and run:

- **Mac Vibe**: Shows your Mac's verdict, `vibing` / `mid` / `cooked` tag, live readings (CPU, memory pressure, swap, thermal state, battery, today's energy consumers), culprit apps, AI agent limits (`% left`, `resets in`, pace forecast), and detected dev servers.
  - `↩` → **Open VibeCheck**
  - `⌘C` → **Copy Status**
  - `⌘R` → **Refresh**
- **Vibe in Menu Bar**: Places the current vibe word (`vibing`, `mid`, `cooked`) and status dot in your Raycast menu bar (refreshes every 1 minute) with a dropdown of top readings and culprits.
- **Culprits**: Lists apps using the most memory, with a dropdown filter to switch to **CPU** (when the VibeCheck deck is open) and `⌘C` / `↩` actions.

### 6. (Optional) Add hotkeys or aliases

1. Open Raycast Settings (`⌘,`) → **Extensions** → **VibeCheck**.
2. Assign a global hotkey (e.g., `⌥V`) or short alias (e.g., `vibe`) to **Mac Vibe** or **Culprits**.
3. Enable or disable **Vibe in Menu Bar** depending on whether you want a Raycast menu bar indicator alongside VibeCheck's own ring.

---

## Bonus: Trigger VibeCheck actions from Raycast (Keep Awake, Deck, Dev Servers)

The Raycast extension is read-only by design, while VibeCheck ships **10 Apple Shortcuts** that can control the app directly. You can run all of them from Raycast using Raycast's built-in **Apple Shortcuts** extension:

1. Open Raycast and search **Apple Shortcuts** (or enable it in Raycast Settings → Extensions → Apple Shortcuts).
2. Create shortcuts in Apple's **Shortcuts** app using VibeCheck actions (**Get Mac Vibe**, **Get Mac Stat**, **Open VibeCheck Deck**, **Keep Mac Awake**, **Let Mac Sleep**, **List Busiest Apps**, **Stop Dev Servers**, **Join Video Call**, **Open Calendar Date**, **Get World Clock Time**).
3. Launch any of those shortcuts directly by name from Raycast.

Alternatively, for a zero-Node script command, create a Raycast **Script Command** calling `/Applications/VibeCheck.app/Contents/Helpers/vibecheck status`.

---

## Troubleshooting

- **"VibeCheck isn't installed or hasn't run yet"**: Open `/Applications/VibeCheck.app` once so it creates `~/Library/Application Support/VibeCheck/status.json`.
- **"Couldn't read VibeCheck's status"**: Check that `/Applications/VibeCheck.app/Contents/Helpers/vibecheck status --json` prints valid JSON without errors.
- **CPU sort option is missing in Culprits**: VibeCheck only samples per-app `ps` CPU while the deck is open (`topCPU` is omitted when the deck is closed to save CPU). Open the VibeCheck deck briefly and refresh.
- **Binary name clash with Homebrew's `vibecheck` formula**: `integrations/raycast` explicitly prefers `/Applications/VibeCheck.app/Contents/Helpers/vibecheck` (and `~/Applications/...`) before falling back to `PATH`, so it works even if an unrelated `vibecheck` binary is on your `PATH`.

---

## Develop

```bash
npm install
npm run typecheck   # tsc --noEmit
npm run lint        # ray lint
npm run build       # ray build -e dist
npm run dev         # ray develop
```

The icon is a copy of `branding/png/icon-512.png`. This extension isn't published to the Raycast Store.
