export const GUIDE_CATEGORIES = [
  { id: 'all', label: 'All Guides' },
  { id: 'core', label: 'Core & Deck' },
  { id: 'monitors', label: 'System Monitors' },
  { id: 'agents', label: 'AI & Hooks' },
  { id: 'extras', label: 'Calendar & Extras' },
  { id: 'automation', label: 'Automation & CLI' },
];

export const GUIDE_CHAPTERS = [
  {
    id: 'getting-started',
    cat: 'core',
    kicker: 'Chapter 01 · Setup',
    badge: '01',
    badgeTone: 'mint',
    title: 'Install & First Launch',
    summary:
      'Install VibeCheck via Terminal without Gatekeeper quarantine, inspect your first ring state, and customize startup and privacy defaults.',
    settingsPath: 'Settings › General & About',
    shortcut: '⌘,',
    shots: [],
    steps: [
      {
        title: 'Install via Homebrew or the SHA-256 script',
        detail:
          'Terminal downloads are not quarantined by macOS, so VibeCheck launches immediately on macOS 14 Sonoma or later. First-time Homebrew users tap and trust `saroj-shahi/tap` once, or install directly after tapping; Homebrew also links the `vibecheck` CLI onto your `PATH`.',
        codeLabel: 'Homebrew Cask (Recommended)',
        code: 'brew tap saroj-shahi/tap\nbrew trust --cask saroj-shahi/tap/vibecheck\nbrew install --cask saroj-shahi/tap/vibecheck',
      },
      {
        title: 'Or install directly with curl',
        detail:
          'If you do not use Homebrew, run the installer script. It fetches the latest `VibeCheck.zip` from GitHub Releases, verifies its SHA-256 checksum, and installs into `/Applications` (or `~/Applications`).',
        codeLabel: 'SHA-256 Installer Script',
        code: 'curl -fsSL https://raw.githubusercontent.com/saroj-shahi/vibecheck/main/scripts/install.sh | bash',
      },
      {
        title: 'Glance at the ring in your menu bar',
        detail:
          'VibeCheck runs quietly in your menu bar—no Dock icon appears unless you open Settings. A full monochrome ring means your Mac is vibing.',
      },
      {
        title: 'Open the Deck & Settings',
        detail:
          'Click the ring to unfold the non-activating Deck cockpit, click any live tile (or press `⌘1`…`⌘9`, `⌘0`) to drill into a module, and press `⌘,` to pick menu bar items or enable Launch at login.',
        codeLabel: 'Fix quarantine if downloaded via browser',
        code: 'xattr -dr com.apple.quarantine /Applications/VibeCheck.app',
      },
    ],
    options: [
      {
        name: 'Launch at login',
        path: 'General › Startup',
        detail: 'Start VibeCheck automatically whenever you sign in to macOS.',
      },
      {
        name: 'Update interval',
        path: 'General › Advanced',
        detail: 'Control monitor sampling cadence; VibeCheck automatically suspends sampling when the display sleeps or screen locks.',
      },
      {
        name: 'Permissions & Privacy',
        path: 'General › Privacy',
        detail: 'Unified TCC permission inspector covering Calendar, Reminders, Location, Bluetooth, Accessibility, and Pasteboard—each requested only when enabled.',
      },
      {
        name: 'Export, import & reset settings',
        path: 'General › Backup & Reset',
        detail: 'Back up your entire configuration to a portable plist, restore it on another Mac, or reset to factory defaults.',
      },
      {
        name: 'Check for updates',
        path: 'About VibeCheck › Updates',
        detail: 'Optional daily GitHub Releases check with release notes and one-step Homebrew upgrade hints.',
      },
    ],
    tip: 'If Homebrew already has an unrelated `vibecheck` formula installed on your `PATH`, invoke `/Applications/VibeCheck.app/Contents/Helpers/vibecheck` directly.',
    keywords: 'install homebrew cask curl sha256 quarantine xattr general startup launch login permissions privacy backup export import reset updates',
  },
  {
    id: 'vibe-ring',
    cat: 'core',
    kicker: 'Chapter 02 · Menu Bar',
    badge: '◎',
    badgeTone: 'sky',
    title: 'The Vibe Ring & Menu Bar',
    summary:
      'Stay monochrome while calm, surface exact culprit badges only when sustained load warrants attention, and pack items cleanly around the MacBook notch.',
    settingsPath: 'Settings › Menu Bar',
    shortcut: '⌘↑ / ⌘↓',
    shots: [
      {
        src: '/assets/menubar.png',
        title: 'Menu Bar Items',
        tag: 'Graph, badge & BS date',
        alt: 'Separate menu bar items: battery, weather, CPU and GPU graphs, temperature, agent limits, network',
      },
      {
        src: '/assets/settings-menubar.png',
        title: 'Menu Bar & Notch Settings',
        tag: 'Live wallpaper preview',
        alt: 'Real VibeCheck Settings window with live Menu Bar and notch preview',
      },
    ],
    steps: [
      {
        title: 'Read the three Vibe Ring states',
        detail:
          'Full monochrome means **Vibing** (all healthy). Two-thirds yellow means **Mid** (sustained CPU, memory pressure, heat, low disk, or fast drain). One-third red means **Cooked** (thermal throttling, critical memory pressure, heavy swap, or low battery).',
      },
      {
        title: 'Hover for plain-English context',
        detail:
          'Hover over the ring for a single verdict sentence. When Mid or Cooked triggers (requiring two consecutive samples with per-module hysteresis so nothing flickers), a compact culprit badge such as `CPU 96%` or `Memory` appears unless that module already has its own item. Recovery sweeps a checkmark through the ring gap.',
      },
      {
        title: 'Use quick ring gestures & drag-and-drop',
        detail:
          'Click to open the Deck, **`⌥`-click** to toggle Keep Awake immediately, or **drag and drop** a file/folder onto the ring to stay awake until it stops changing (downloads/exports) or drop an app to stay awake while it runs.',
      },
      {
        title: 'Arrange items around the notch',
        detail:
          'Open **Settings › Menu Bar** (`⌘,`). Test your layout on the live Vivid/Dark/Light wallpaper preview stage, drag rows or press **`⌘↑` / `⌘↓`** to reorder modules, and pick per-item display modes (graph, icon, or value).',
      },
    ],
    options: [
      {
        name: 'Menu bar style',
        path: 'Menu Bar › Style',
        detail: 'Choose Just the vibe ring (lowest ~3–4% CPU idle overhead), One combined capsule, or Separate 16×16 module items.',
      },
      {
        name: 'Vibe ring & agent pulse',
        path: 'Menu Bar › Style',
        detail: 'Stay strictly monochrome when vibing or keep color active, and enable gentle ring pulsing whenever a Vibe Hook reports `needs_input`.',
      },
      {
        name: 'Item spacing & colorful graphs',
        path: 'Menu Bar › Advanced',
        detail: 'Pick Compact, Tight, Normal, or Custom gap + per-module padding, and toggle colorful vs monochrome mini history bars.',
      },
      {
        name: 'Fit around the camera notch',
        path: 'Menu Bar › Advanced',
        detail: 'Automatically overflows items into a tidy `+N` badge so macOS never silently hides your ring behind the MacBook Pro/Air notch.',
      },
      {
        name: 'Menu bar items & order',
        path: 'Menu Bar › Items',
        detail: 'Enable or hide individual modules and reorder them cleanly using drag handles or `⌘↑` / `⌘↓`.',
      },
    ],
    tip: 'If you cannot see an item in macOS, re-open VibeCheck to summon **Settings › Menu Bar** and enable **Fit around the camera notch** or switch to **One combined item**.',
    keywords: 'vibe ring vibing mid cooked monochrome hysteresis culprit badge drag drop notch combined spacing colorful graphs pulse reorder',
  },
  {
    id: 'deck',
    cat: 'core',
    kicker: 'Chapter 03 · Cockpit',
    badge: '⊞',
    badgeTone: 'violet',
    title: 'The Deck, Quick Controls & Glass Appearance',
    summary:
      'A 372 pt non-activating Liquid Glass cockpit anchored under your menu bar that delivers instant answers and hardware controls without stealing focus.',
    settingsPath: 'Settings › General',
    shortcut: '⌃⌥⌘1…0',
    shots: [
      {
        src: '/assets/deck.png',
        title: 'The Deck',
        tag: '372 pt glass cockpit',
        alt: 'Real VibeCheck Deck popover showing verdict, quick controls, summary card, and live tiles',
      },
      {
        src: '/assets/settings-general.png',
        title: 'General & Deck Glass Settings',
        tag: 'Live opacity preview',
        alt: 'VibeCheck Settings General page showing Deck glass opacity preview and startup options',
      },
    ],
    steps: [
      {
        title: 'Open without leaving your active app',
        detail:
          'Click the menu bar ring (or press **`⌃⌥⌘1`…`⌃⌥⌘0`** to open directly into a module). The Deck floats as a non-activating panel so your editor or browser never loses focus.',
      },
      {
        title: 'Read the verdict & Summary Card',
        detail:
          'The header prints one plain-English sentence naming the loudest culprit app (with opt-in on-device **Explain my Mac** on macOS 26+). Below sits a 2×2 Summary Card with uptime, top app now, today’s energy leader, and tightest AI agent limit.',
      },
      {
        title: 'Adjust hardware with Quick Controls',
        detail:
          'Mute your **Mic**, toggle **Bluetooth** (protected by a double-tap safeguard whenever a Bluetooth keyboard or mouse is connected), export a **Share Vibe Card**, or drag the live **volume** and **built-in display brightness** sliders.',
      },
      {
        title: 'Unfold tiles with clicks or keyboard',
        detail:
          'Click any live bento tile—or navigate with **Arrow keys + `↩`** or **`⌘1`…`⌘9`, `⌘0`**—to unfold its 312 pt detail card. Press **`Esc`** once to fold back home, and **`Esc`** again to close. Quit uses a two-click confirmation to prevent accidental exits.',
      },
    ],
    options: [
      {
        name: 'Quick toggles & summary card',
        path: 'General › Deck',
        detail: 'Show or hide the Mic, Bluetooth, Share, Volume/Brightness controls and the 2×2 Summary Card row.',
      },
      {
        name: 'Popover opacity',
        path: 'General › Deck',
        detail: 'Tune Deck Liquid Glass transparency and blur live against Vivid, Dark, and Light preview backdrops.',
      },
      {
        name: 'On-device explanations',
        path: 'General',
        detail: 'Opt in to macOS 26 Apple Foundation Models for local natural-language explanations of current system state.',
      },
    ],
    tip: 'Every unfolded detail panel includes a direct shortcut button to its own Settings section—and **Open in Activity Monitor** on CPU and Memory.',
    keywords: 'deck popover cockpit quick controls mic mute bluetooth safeguard brightness volume summary card opacity glass explain',
  },
  {
    id: 'command-palette',
    cat: 'core',
    kicker: 'Chapter 04 · Actions & Clipboard',
    badge: '⌘K',
    badgeTone: 'violet',
    title: '⌘K Command Palette, Clipboard & Utilities',
    summary:
      'Open the Deck and immediately start typing—jump to individual Settings controls, compute dates inline, search clipboard history, clean your keyboard, or quit top CPU culprits.',
    settingsPath: 'Settings › Clipboard & Shortcuts',
    shortcut: '⌘K',
    shots: [
      {
        src: '/assets/palette.png',
        title: '⌘K Command Palette',
        tag: 'Type-to-act',
        alt: 'Real VibeCheck Command Palette for modules, settings, and quick actions',
      },
    ],
    steps: [
      {
        title: 'Summon search by just typing',
        detail:
          'Open the Deck and press **`⌘K`**—or simply start typing anywhere inside the Deck. The 8 most recent commands automatically float to the top.',
      },
      {
        title: 'Jump straight to any individual Setting',
        detail:
          'Type exact setting keywords like `notch`, `chime`, `glass`, `airpods`, or `token reset`. Selecting a hit opens Settings, expands the right disclosure group or Clock sub-tab, scrolls cleanly, and highlights the control.',
      },
      {
        title: 'Run inline actions & utility modes',
        detail:
          'Press **`⌘↩`** for row sub-actions, run the inline **Date & Time Calculator**, start Keep Awake or focus timers, add an Apple Reminders to-do, launch **Keyboard Cleaning Mode**, trigger **Find My Cursor**, empty Trash, or quit the top 3 CPU apps (two-step confirmation).',
      },
      {
        title: 'Access Clipboard History & Pinned Snippets',
        detail:
          'Enable clipboard capture in **Settings › Clipboard** (off by default), then type `clip` in `⌘K` to search recent copies or paste pinned snippets without leaving your workflow.',
      },
    ],
    options: [
      {
        name: 'Keep clipboard history',
        path: 'Clipboard',
        detail: 'Off by default. Configure max history limit, whether to persist across restarts, and one-click pasteboard clear.',
      },
      {
        name: 'Ignored apps',
        path: 'Clipboard › Privacy',
        detail: 'Exclude password managers like 1Password or Bitwarden so sensitive secrets are never recorded.',
      },
      {
        name: 'Pinned snippets',
        path: 'Clipboard',
        detail: 'Save reusable commands, prompts, or email templates pinned at the top of your `clip` results.',
      },
      {
        name: 'Global keyboard shortcuts',
        path: 'Shortcuts',
        detail: 'Customize hotkeys for Keep Awake (`⌃⌥⌘A`), Find Cursor, Join Call, Clipboard, and module panels `1–9, 0`.',
      },
    ],
    tip: 'If another app holds macOS Secure Event Input (for example a password prompt), global hotkeys pause automatically and the Deck shows a status pill explaining why.',
    keywords: 'command palette cmd k search settings clipboard snippets clip ignore password manager keyboard cleaning cursor trash quit cpu',
  },
  {
    id: 'cpu-gpu',
    cat: 'monitors',
    kicker: 'Chapter 05 · Compute Monitors',
    badge: 'CPU',
    badgeTone: 'sky',
    title: 'CPU, GPU & 30-Day Vibe Replay',
    summary:
      'Inspect Performance vs Efficiency core splits, Apple Silicon GPU wattage, folded helper processes, and interactive 24H / 7D / 30D Vibe Replay timelines.',
    settingsPath: 'Monitors › CPU & GPU',
    shortcut: '⌘1 / ⌘2',
    shots: [
      {
        src: '/assets/cpu.png',
        title: 'CPU & Vibe Replay',
        tag: 'P/E cores & 30D timeline',
        alt: 'Real VibeCheck CPU panel with P/E core bars and Vibe Replay timeline',
      },
      {
        src: '/assets/gpu.png',
        title: 'Apple Silicon GPU',
        tag: 'Renderer, tiler & power',
        alt: 'Real VibeCheck GPU panel showing utilization, renderer/tiler split, VRAM and power',
      },
    ],
    steps: [
      {
        title: 'Open CPU (`⌘1`) or GPU (`⌘2`)',
        detail:
          'Each detail panel follows one calm rhythm: hero metric and plain-English summary at the top, followed by scrubbable **Live / 1H / 24H** charts.',
      },
      {
        title: 'Inspect P/E cores & GPU breakdown',
        detail:
          'In **CPU**, inspect user vs system split, individual Performance and Efficiency core bars, load average, and thermal state. In **GPU**, inspect utilization, renderer/tiler split, GPU memory, core count, and live Apple Silicon GPU wattage.',
      },
      {
        title: 'Spot folded helper apps and quit culprits',
        detail:
          'Helper processes (like browser renderers or build workers) are folded into their parent app row so you immediately see the real owner—with one-click quit actions when a process runs away.',
      },
      {
        title: 'Scrub 24H / 7D / 30D Vibe Replay',
        detail:
          'Expand **Vibe Replay** inside the CPU panel to hover daily health timelines across 24 hours, 7 days, or 30 days and review your weekly top culprit summary.',
      },
    ],
    options: [
      {
        name: 'Menu bar presentation',
        path: 'Monitors › CPU / GPU',
        detail: 'Display mini history sparkline bars, percentage text, or hide the standalone item and rely on the Vibe Ring.',
      },
      {
        name: 'Module visibility & hotkey',
        path: 'Monitors › CPU / GPU',
        detail: 'Enable or disable either monitor completely and inspect `⌃⌥⌘1` (CPU) or `⌃⌥⌘2` (GPU) global bindings.',
      },
    ],
    tip: 'Click **Activity Monitor** in the CPU or Memory panel footer whenever you want to inspect raw Mach threads alongside VibeCheck’s folded summary.',
    keywords: 'cpu gpu p core e core vibe replay timeline renderer tiler vram power folded apps load average activity monitor',
  },
  {
    id: 'memory-network-disk',
    cat: 'monitors',
    kicker: 'Chapter 06 · Memory, Net & I/O',
    badge: 'MEM',
    badgeTone: 'sky',
    title: 'Memory, Network & Disk Monitors',
    summary:
      'Catch hourly RAM growth leaks early, monitor per-app bandwidth, stop forgotten localhost dev servers on listening ports, and inspect local volumes and USB trees.',
    settingsPath: 'Monitors › Memory, Network & Disk',
    shortcut: '⌘3 / ⌘4 / ⌘5',
    shots: [
      {
        src: '/assets/memory.png',
        title: 'Memory & Pressure',
        tag: 'Swap & hourly growth',
        alt: 'Real VibeCheck Memory panel with pressure bar and hourly app growth',
      },
      {
        src: '/assets/network.png',
        title: 'Network & Ports',
        tag: 'Dev server stopper',
        alt: 'Real VibeCheck Network panel showing upload/download rates, Wi-Fi info, and listening ports',
      },
    ],
    steps: [
      {
        title: 'Inspect interactive Memory pressure (`⌘3`)',
        detail:
          'Hover segments of the stacked bar to break down **App, Wired, Compressed, and Cached** memory, monitor swap size, and see which app grew fastest over the last hour.',
      },
      {
        title: 'Check Network & listening ports (`⌘4`)',
        detail:
          'View per-interface upload/download rates (`Offline` in menu bar when disconnected), Wi-Fi link details, local IP, and top apps by traffic.',
      },
      {
        title: 'Stop forgotten dev servers in one click',
        detail:
          'Scroll to **Listening Ports** inside Network (or run **"Stop forgotten dev servers"** in `⌘K`) to spot lingering Vite, Next.js, or Node servers and stop them cleanly without `lsof` + `kill`.',
      },
      {
        title: 'Monitor Disk I/O & USB devices (`⌘5`)',
        detail:
          'Track live read/write throughput, free space across every local volume, and the live connected USB device tree.',
      },
    ],
    options: [
      {
        name: 'Public IP address lookup',
        path: 'Monitors › Network',
        detail: 'Off by default. Turn on only if you want your external IP fetched via `api.ipify.org` inside the Network card.',
      },
      {
        name: 'Pressure & throughput items',
        path: 'Menu Bar › Items',
        detail: 'Show pressure-colored memory `%`, live ↑/↓ network rates, or read/write disk rates directly in the menu bar.',
      },
    ],
    tip: 'If an app gains +1 GB over 45 minutes, enable **Smart Alerts** in `Settings › Alerts` to get warned automatically about memory leaks.',
    keywords: 'memory pressure swap hourly growth leak network wifi public ip listening ports dev server stopper disk usb volumes',
  },
  {
    id: 'sensors-battery',
    cat: 'monitors',
    kicker: 'Chapter 07 · Thermals & Energy',
    badge: 'BAT',
    badgeTone: 'mint',
    title: 'Sensors, Battery & Energy Leaderboard',
    summary:
      'Track SoC/SSD/battery thermals, fan RPM, adapter wattage, 90-day battery wear, Overnight Sleep Drain, and which apps or AI CLIs drained your charge today.',
    settingsPath: 'Monitors › Sensors & Battery',
    shortcut: '⌘6 / ⌘7',
    shots: [
      {
        src: '/assets/sensors.png',
        title: 'Sensors & Fan',
        tag: 'SoC, SSD & wattage',
        alt: 'Real VibeCheck Sensors panel with thermal readouts and wattage',
      },
      {
        src: '/assets/battery.png',
        title: 'Battery & Energy',
        tag: '90-day health & leaderboard',
        alt: 'Real VibeCheck Battery panel with health, wattage, and energy leaderboard',
      },
    ],
    steps: [
      {
        title: 'Read real hardware Sensors (`⌘6`)',
        detail:
          'View SoC, SSD, and battery temperatures alongside fan RPM and system vs adapter wattage. Any sensor your Mac hardware does not expose is hidden automatically instead of showing fake zeros.',
      },
      {
        title: 'Audit Battery health & wattage (`⌘7`)',
        detail:
          'Inspect charging state, estimated time remaining, live net wattage, max capacity %, cycle count, and 90-day charge + battery health history charts.',
      },
      {
        title: 'Review today’s Energy Leaderboard',
        detail:
          'Check **Energy used today / yesterday by app** (with dedicated AI CLI logos alongside GUI apps) and **Overnight Sleep Drain** to catch background wakeups.',
      },
      {
        title: 'Monitor Bluetooth accessory batteries',
        detail:
          'Check battery levels for paired mice, keyboards, trackpads, and headphones directly inside the Battery panel.',
      },
    ],
    options: [
      {
        name: 'Hottest temperature badge',
        path: 'Menu Bar › Items › Sensors',
        detail: 'Shows your highest live thermal reading in the menu bar in °C or °F.',
      },
      {
        name: 'Turn Bluetooth off while the Mac sleeps',
        path: 'Keep Awake › Sleep & Display',
        detail: 'Automatically suspends Bluetooth during sleep and restores it on wake to curb overnight battery drain.',
      },
    ],
    tip: 'Pair Sensors alerts with **Slow charger** warnings in `Settings › Alerts` to know immediately when a hub or cable isn’t keeping up with load.',
    keywords: 'sensors temperature soc ssd fan rpm adapter wattage battery health cycles 90 day overnight sleep drain energy leaderboard bluetooth airpods',
  },
  {
    id: 'ai-agents',
    cat: 'agents',
    kicker: 'Chapter 08 · Local AI Telemetry',
    badge: 'AI',
    badgeTone: 'violet',
    title: 'AI Agents & Zero-Polling Vibe Hooks',
    summary:
      'Count tokens, monitor 5-hour/weekly plan quotas, forecast exact run-out times from local CLI logs, and pulse the Vibe Ring from external scripts via Vibe Hooks.',
    settingsPath: 'Monitors › Agents',
    shortcut: '⌘8',
    shots: [
      {
        src: '/assets/agents.png',
        title: 'AI Agents Panel',
        tag: 'Pace & run-out forecast',
        alt: 'Real VibeCheck AI Agents panel tracking Claude Code sessions, limits, and token pace',
      },
      {
        src: '/assets/showcase-agents.png',
        title: 'Multi-Agent Overview',
        tag: '5 local CLIs + Hooks',
        alt: 'Track every AI agent from your menu bar: Claude Code, Codex, GitHub Copilot, OpenCode and Antigravity',
      },
    ],
    steps: [
      {
        title: 'Enable your local AI CLI sources',
        detail:
          'Open **Agents (`⌘8`)** or **Settings › Agents**. VibeCheck parses local files only (nothing leaves your Mac) from **Claude Code** (`~/.claude`), **Codex** (`~/.codex`), **GitHub Copilot CLI** (`~/.copilot`), **OpenCode** (`~/.local/share/opencode`), and **Antigravity** (`~/.gemini/antigravity`). Toggle unused CLIs off to hide them.',
      },
      {
        title: 'Check active sessions, pace & run-out time',
        detail:
          'Inspect tokens today, hoverable 24H/7D bars, currently running sessions, busiest projects/models, and pace bars for Codex, Copilot, Antigravity, and Claude’s 5-hour / weekly windows (e.g. *"Runs out ~7:03 PM"* or *"On pace to last until reset"*).',
      },
      {
        title: 'Add multiple Claude profiles & Agent Watch',
        detail:
          'VibeCheck auto-discovers `~/.claude-*` folders or lets you select a custom folder in **Settings › Agents**. Turn on **Agent Watch** (`Keep Awake › Work & Activity`) so your Mac stays awake while an agent works and notifies you after runs of 10+ minutes.',
      },
      {
        title: 'Wire zero-polling Vibe Hooks',
        detail:
          'Any script or agent hook can display a live pill in the Deck by writing JSON to `~/.config/vibecheck/hooks/<id>.json` (watched via `DispatchSource`, zero polling, auto-expires by `ttlSeconds`). Supported states: `active`, `idle`, `needs_input`, `done`, `error`. Starter scripts live in `examples/hooks/`.',
        codeLabel: '~/.config/vibecheck/hooks/claude-code.json',
        code: '{\n  "id": "claude-code",\n  "label": "Claude Code",\n  "value": "needs you",\n  "state": "needs_input",\n  "icon": "hand.raised.fill",\n  "updatedAt": "2026-11-23T08:30:00Z",\n  "ttlSeconds": 300\n}',
      },
    ],
    options: [
      {
        name: 'AI agent sources & Claude account',
        path: 'Agents',
        detail: 'Enable/disable each CLI provider and point to custom `~/.claude-*` account directories.',
      },
      {
        name: 'Live Claude & Antigravity plan limits',
        path: 'Agents › Plan Limits',
        detail: 'Toggle between local token window estimation and live quota sync via your local `claude` CLI / Antigravity logs.',
      },
      {
        name: 'Token reset notifications',
        path: 'Agents › Notifications',
        detail: 'Get notified the moment your 5-hour or weekly quota window resets across Claude, Codex, Copilot, or Antigravity.',
      },
      {
        name: 'Pulse the ring when an agent needs you',
        path: 'Menu Bar › Style',
        detail: 'Gently pulses the menu bar Vibe Ring whenever a Vibe Hook enters the `needs_input` state.',
      },
    ],
    tip: 'If you run overnight coding sessions, pair **Awake while an AI agent is working** (`Keep Awake › Work & Activity`) with a **20% battery floor** so your laptop never drains flat unplugged.',
    keywords: 'ai agents claude codex copilot opencode antigravity tokens quota limit forecast vibe hooks json needs_input reset notification profile',
  },
  {
    id: 'calendar-todo-weather',
    cat: 'extras',
    kicker: 'Chapter 09 · Calendar, To-do & Weather',
    badge: 'BS',
    badgeTone: 'sky',
    title: 'Date & Time, Nepali Calendar (BS), To-do & Weather',
    summary:
      'Unified AD & offline-first Nepali Bikram Sambat (BS 2000–2099) calendar, world clocks with Time Travel, Apple Calendar + Reminders, video call links, hourly chime, and Open-Meteo weather.',
    settingsPath: 'Extras › Date & Time, Weather & To-do',
    shortcut: '⌘9 / ⌘0',
    shots: [
      {
        src: '/assets/nepali-calendar.png',
        title: 'Nepali BS Calendar',
        tag: 'Devanagari & Nepal holidays',
        alt: 'Real VibeCheck unified AD and Nepali Bikram Sambat calendar',
      },
      {
        src: '/assets/nepali-calendar-converter.png',
        title: 'English BS & Date Converter',
        tag: 'Inline BS ⇄ AD converter',
        alt: 'VibeCheck Nepali Calendar in English script with inline BS to AD date converter',
      },
    ],
    steps: [
      {
        title: 'Explore unified AD & Nepali BS calendars',
        detail:
          'Open **Date & Time**. Switch seamlessly between **BS** and **AD** month grids (supporting **BS 2000–2099** / 1943–2043 AD with faded adjacent days), toggle **Devanagari (`ने`)** or **English (`EN`)** script, spot official Nepal holidays in red with festival countdowns, and copy dates with the inline **BS ⇄ AD Converter**.',
      },
      {
        title: 'Customize World Clocks, Calls & Chime',
        detail:
          'Pin world clocks with UTC offsets and scrub future meeting times using the **Time Travel** slider. Turn on opt-in Apple Calendar events and cross-list Reminders dots to reveal one-click **20+ video call join links**, Next Event in the menu bar, and customizable fullscreen or banner meeting alerts.',
      },
      {
        title: 'Manage Tasks in Apple Reminders To-do',
        detail:
          'Enable the **To-do** module and pick any Apple Reminders list. Add multi-line items with notes, due date/time, and priority; tap checkboxes to complete with a 4-second undo grace bar; and collapse completed tasks.',
      },
      {
        title: 'Set your Weather city without Location permission',
        detail:
          'Open **Settings › Weather** and search any city by name. Forecasts (current, next 12 hours, 7-day outlook) come from Open-Meteo using only the city coordinates—Location access is never requested.',
      },
    ],
    options: [
      {
        name: 'Clock format, seconds & week numbers',
        path: 'Date & Time › Clock & World',
        detail: 'Use presets or custom date patterns, toggle live seconds, show ISO week numbers, and toggle the mini calendar icon.',
      },
      {
        name: 'Nepali Calendar (Bikram Sambat)',
        path: 'Date & Time › Clock & World',
        detail: 'Show BS date (`१४ मंसिर` / `14 Mangsir`) beside your clock, independent "Show year" toggles for AD & BS, plus weekly offline Panchanga updates (`Check Now`).',
      },
      {
        name: 'World clocks',
        path: 'Date & Time › Clock & World',
        detail: 'Add cities, compare UTC offsets, and pin priority time zones straight to the menu bar.',
      },
      {
        name: 'Calendar events & upcoming menu bar item',
        path: 'Date & Time › Calendar & Calls',
        detail: 'Display your next meeting in the menu bar plus toggle **Show room, location and meeting link** inside the agenda.',
      },
      {
        name: 'Reminders in calendar',
        path: 'Date & Time › Calendar & Calls',
        detail: 'Overlay Apple Reminders day dots, overdue counts, undated items, and quick-add directly inside the calendar.',
      },
      {
        name: 'Meeting notifications & fullscreen alert',
        path: 'Date & Time › Calendar & Calls',
        detail: 'Customize fullscreen alert background (blur/dark), displays, room/attendees/notes visibility, snooze, sound, and auto-dismiss.',
      },
      {
        name: 'Hourly chime',
        path: 'Date & Time › Hourly Chime',
        detail: 'Play subtle bells on the hour, half-hour, or quarter-hour with custom sound, volume, and active-hours window.',
      },
      {
        name: 'Weather city & units / Apple Reminders list',
        path: 'Weather / To-do',
        detail: 'Pick Celsius/Fahrenheit and city for Weather, or bind To-do to any iCloud/local Apple Reminders list.',
      },
    ],
    tip: 'Nepali BS month lengths are finalized through BS 2084 and festivals through BS 2081–2084; newly published Panchanga data syncs without needing a full app update when enabled.',
    keywords: 'date time nepali calendar bikram sambat bs ad converter devanagari holidays chime world clock meeting fullscreen alert todo reminders weather open-meteo',
  },
  {
    id: 'keep-awake',
    cat: 'automation',
    kicker: 'Chapter 10 · Power Assertion',
    badge: '☕',
    badgeTone: 'mint',
    title: 'Keep Awake (Native IOKit)',
    summary:
      'Prevent idle sleep reliably—visible in `pmset -g assertions`—via the 350 ms radial hold dial, focus timers, app watchers, or 8 automatic hardware/work triggers.',
    settingsPath: 'Settings › Keep Awake',
    shortcut: '⌃⌥⌘A / ⌥-Click',
    shots: [
      {
        src: '/assets/settings-keepawake.png',
        title: 'Keep Awake Settings',
        tag: 'Timers & 8 auto triggers',
        alt: 'Settings Keep Awake: start a session, stay awake until a time, and automatic triggers',
      },
    ],
    steps: [
      {
        title: 'Toggle manually in four ways',
        detail:
          'Click the coffee cup in the Deck, **`⌥`-click** the menu bar Vibe Ring, press **`⌃⌥⌘A`** anywhere, toggle the **Control Center** Keep Awake control (macOS 26+), or automate via Shortcuts.',
      },
      {
        title: 'Use the 350 ms Hold Dial for timed sessions',
        detail:
          'Press and hold the Deck cup for 350 ms and drag up / right / down / left for **`15m` / `1h` / `4h` / `∞`**. Click once for focus sessions (`25` / `50` / `90 min`), *"Until a time of day"*, or *"While an app is running"*.',
      },
      {
        title: 'Drop a file, folder, or app onto the ring',
        detail:
          'Download or export running late? Drag the target file or folder onto the menu bar ring—VibeCheck stays awake until file size stops changing. Drop an `.app` to stay awake until it quits.',
      },
      {
        title: 'Configure automatic triggers & battery safety',
        detail:
          'In **Settings › Keep Awake**, enable rules for charger power, external displays, specific Wi-Fi SSIDs, weekly schedules, AI agents, active calls, or browser/file downloads, then set a **battery floor %** safety cutoff.',
      },
    ],
    options: [
      {
        name: 'Default keep-awake session',
        path: 'Keep Awake',
        detail: 'Pick default manual duration (`15m`, `1h`, `4h`, `∞`, or fixed clock time) when pressing `⌃⌥⌘A` or `⌥`-clicking.',
      },
      {
        name: 'Power & Hardware triggers',
        path: 'Keep Awake › Power & Hardware',
        detail: 'Auto-assert while plugged in, connected to an external monitor, joined to chosen Wi-Fi SSIDs (asks Location only if used), or on a weekly day/time schedule.',
      },
      {
        name: 'Work & Activity triggers',
        path: 'Keep Awake › Work & Activity',
        detail: 'Stay awake automatically while AI agents are active, camera/mic calls are running, downloads change, or at VibeCheck launch.',
      },
      {
        name: 'Display sleep & battery floor',
        path: 'Keep Awake › Sleep & Display',
        detail: 'Choose whether to allow the display to sleep during assertions, and automatically cancel Keep Awake below your battery % threshold.',
      },
    ],
    tip: 'Like `caffeinate`, Keep Awake prevents idle sleep—closing your MacBook lid will still put macOS to sleep cleanly.',
    keywords: 'keep awake caffeinate iokit hold dial focus timer trigger wifi external display charger downloads battery floor pmset',
  },
  {
    id: 'alerts',
    cat: 'automation',
    kicker: 'Chapter 11 · Notifications',
    badge: '!',
    badgeTone: 'red',
    title: 'Plain-English Alerts & Call Guard',
    summary:
      'Build readable threshold sentences with live `Now X` gauges, catch memory leaks or thermal throttling automatically, and hold noisy alerts during calls or Focus.',
    settingsPath: 'Settings › Alerts',
    shortcut: 'Bell Icon',
    shots: [
      {
        src: '/assets/settings-alerts.png',
        title: 'Plain-English Alert Rules',
        tag: 'Sentence rules & gauges',
        alt: 'Settings Alerts: rules written as sentences',
      },
    ],
    steps: [
      {
        title: 'Write & tune rules as plain sentences',
        detail:
          'Open **Settings › Alerts**. Each rule reads naturally—for example: *"Alert when **CPU usage** is **above** **90%** for **1 min**."* Click any capsule to edit metrics, comparators, or durations.',
      },
      {
        title: 'Scrub thresholds against live `Now X` gauges',
        detail:
          'Drag numeric capsules sideways (`⌥`-drag for fine steps, or press `↑`/`↓` when focused). A live `Now X` readout and hairline meter show exactly where your threshold sits right now, with an inline notification banner preview.',
      },
      {
        title: 'Enable Smart & Activity Alerts',
        detail:
          'Opt into automatic intelligence for **app memory leaks** (+1 GB over 45 min), **sustained thermal throttling** (5+ min), **slow charger draining while plugged in**, and **long AI agent completions** (10+ min)—rate-limited to once per culprit every 2 hours.',
      },
      {
        title: 'Stay undisturbed with Call Guard & Focus',
        detail:
          'Call Guard is active by default: whenever your camera or mic is in use, non-critical notifications wait until the call ends (critical battery/heat still break through), display sleep is prevented, and a >100% CPU spike gives a one-click **Quit** button. Configure per-Focus rules in **System Settings › Focus › Add Filter › VibeCheck**.',
      },
    ],
    options: [
      {
        name: 'Threshold alert rules',
        path: 'Alerts',
        detail: 'Sentence rules for CPU usage, SoC temperature, memory pressure, battery level, and free disk space.',
      },
      {
        name: 'Smart & activity alerts',
        path: 'Alerts › Smart Alerts',
        detail: 'Zero-config anomaly detection for memory leaks, sustained throttling, underpowered chargers, and finished agent runs.',
      },
      {
        name: 'Call Guard & Deck Bell',
        path: 'Alerts & Deck Header',
        detail: 'Camera/mic quiet mode during video calls, plus the Deck **bell** retaining your last 20 alerts and Keep Awake endings.',
      },
      {
        name: 'Restore defaults & test notification',
        path: 'Alerts › Advanced',
        detail: 'Fire a test macOS notification banner or reset modified threshold rules back to factory defaults.',
      },
    ],
    tip: 'Use **Test Notification** in `Settings › Alerts › Advanced` right after granting notification permissions to confirm banners appear as expected.',
    keywords: 'alerts notifications sentence rules now x gauge memory leak throttling slow charger call guard focus filter deck bell test',
  },
  {
    id: 'integrations',
    cat: 'automation',
    kicker: 'Chapter 12 · CLI, Widgets & Raycast',
    badge: '>_',
    badgeTone: 'mint',
    title: 'Widgets, Vibe Card, CLI, Raycast & Siri',
    summary:
      'Script against `vibecheck status --json`, add full-color or tinted Desktop Widgets, share privacy-safe 1200×630 Vibe Cards, import the Raycast extension, and run 10 App Intents.',
    settingsPath: 'Integrations & Shortcuts',
    shortcut: 'Hey Siri',
    shots: [],
    steps: [
      {
        title: 'Query `vibecheck` from scripts & prompts',
        detail:
          'VibeCheck bundles a zero-overhead CLI (linked by Homebrew, or at `/Applications/VibeCheck.app/Contents/Helpers/vibecheck`) that reads `~/Library/Application Support/VibeCheck/status.json` directly with zero subprocess overhead.',
        codeLabel: 'Bundled CLI Commands',
        code: 'vibecheck status            # Plain-English status line\nvibecheck status --json     # Full JSON incl. limits[].runsOutAt & energyToday\nvibecheck mood              # Exits 0 (vibing), 1 (mid), or 2 (cooked)\nvibecheck culprits --top 5  # Top processes (--by cpu while Deck is open)',
      },
      {
        title: 'Import the official Raycast extension',
        detail:
          'Install dependencies inside `integrations/raycast` and run `npm run dev` while Raycast is open to import **Mac Vibe**, **Vibe in Menu Bar**, and **Culprits**. Once registered, press `Ctrl+C`—commands remain installed.',
        codeLabel: 'Raycast Local Import',
        code: 'cd integrations/raycast\nnpm install\nnpm run dev',
      },
      {
        title: 'Add Desktop Widgets & Control Center toggle',
        detail:
          'Right-click your Desktop › **Edit Widgets** › search **VibeCheck** to add **Vibe** (small ring + verdict) or **CPU and Memory** (medium sparklines) in full-color, tinted, or clear styles. On macOS 26+, pin **Keep Awake** in Control Center.',
      },
      {
        title: 'Export Vibe Cards & trigger Siri / Shortcuts',
        detail:
          'Click **Share** in the Deck (or `⌘K` › **Share Vibe Card**) to export a crisp 1200×630 PNG with Light/Dark theme and a **"Hide app names"** privacy toggle. Or run Shortcuts/Siri intents like **Get Mac Vibe**, **Get Mac Stat**, **Open VibeCheck Deck**, **Keep Mac Awake**, **Let Mac Sleep**, **What’s Slowing My Mac**, and **Stop Dev Servers**.',
      },
    ],
    options: [
      {
        name: 'WidgetKit styles',
        path: 'macOS Desktop › Edit Widgets',
        detail: 'Supports Small (Vibe) and Medium (CPU & Memory) widgets across Full-Color, Tinted, and Clear Liquid Glass styles.',
      },
      {
        name: 'Vibe Card privacy toggle',
        path: 'Deck › Share',
        detail: 'Hide running app names before copying or saving your 1200×630 PNG card locally (nothing is uploaded).',
      },
      {
        name: '10 App Intents (Siri & Shortcuts)',
        path: 'Apple Shortcuts app',
        detail: 'Automate Focus modes, morning checkups, or dev server cleanup with native confirmations.',
      },
      {
        name: 'Raycast extension source',
        path: 'integrations/raycast',
        detail: 'Requires VibeCheck launched at least once (`status.json` present) and Node.js 22+.',
      },
    ],
    tip: 'Use `vibecheck mood` inside shell scripts or CI hooks—its `0` / `1` / `2` exit codes map directly to Vibing / Mid / Cooked without parsing JSON.',
    keywords: 'cli json raycast widgetkit desktop widgets control center vibe card png siri shortcuts app intents exit code tmux starship',
  },
];

export const KEYBOARD_SHORTCUTS = [
  { keys: '⌃⌥⌘1 … ⌃⌥⌘9, ⌃⌥⌘0', where: 'Anywhere', does: 'Open the Deck directly on modules 1–10 (To-do opens from its item or tile)' },
  { keys: '⌃⌥⌘A', where: 'Anywhere', does: 'Toggle Keep Awake assertion on or off' },
  { keys: '⌘K or start typing', where: 'Deck', does: 'Open Command Palette (includes deep Settings search)' },
  { keys: '⌘1 … ⌘9, ⌘0', where: 'Deck', does: 'Jump directly to a module detail panel' },
  { keys: 'Arrow keys, ↩', where: 'Deck', does: 'Move between live tiles and unfold one' },
  { keys: '⌘↩', where: 'Deck', does: 'Open contextual actions for a palette row' },
  { keys: 'Esc', where: 'Deck', does: 'Fold back to Deck home, then close' },
  { keys: '⌘,', where: 'Deck', does: 'Open Settings window' },
  { keys: '⌘F', where: 'Settings', does: 'Focus sidebar deep search (↑ / ↓ / ↩ to jump & highlight)' },
  { keys: '⌥⌘S', where: 'Settings', does: 'Hide or show the Settings sidebar' },
  { keys: '⌘↑ / ⌘↓', where: 'Settings › Menu Bar', does: 'Reorder the focused menu bar item' },
];
