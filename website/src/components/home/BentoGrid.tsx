import { AnimatePresence, motion } from 'framer-motion';
import {
  BatteryCharging,
  Bell,
  Bot,
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CloudSun,
  Coffee,
  Command,
  Cpu,
  HardDrive,
  Layers,
  MemoryStick,
  PhoneOff,
  Search,
  Sparkles,
  Thermometer,
  Wifi,
  X,
} from 'lucide-react';
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { APPLE_SPRING, SNAPPY_SPRING, VIEWPORT_ONCE } from '../../lib/motion';
import type { ModuleItem, SiteData } from '../../types/site';
import { GlassSurface } from '../ui/GlassSurface';

export interface BentoGridProps {
  siteData: SiteData;
}

/* -------------------------------------------------------------------------- */
/* Card 1: The Deck & ⌘K Command Palette                                      */
/* -------------------------------------------------------------------------- */

interface PaletteCommand {
  id: string;
  title: string;
  subtitle: string;
  shortcut: string;
  category: string;
  feedbackTitle: string;
  feedbackDetail: string;
}

const PALETTE_COMMANDS: PaletteCommand[] = [
  {
    id: 'quit-loudest',
    title: 'Quit loudest app',
    subtitle: 'Chrome Helper · 142% CPU (folded 9 processes)',
    shortcut: '⌘⇧Q',
    category: 'Action',
    feedbackTitle: 'Quit Chrome Helper',
    feedbackDetail: 'CPU dropped 142% → 14% · Mac is vibing again',
  },
  {
    id: 'keep-awake-1h',
    title: 'Keep Awake 1h',
    subtitle: 'Native IOKit assertion · stops on low battery',
    shortcut: '⌃⌥⌘A',
    category: 'Power',
    feedbackTitle: 'Keep Awake active for 1h',
    feedbackDetail: 'IOKit assertion held · idle sleep paused until +60m',
  },
  {
    id: 'explain-mac',
    title: 'Explain my Mac',
    subtitle: 'Plain-English on-device verdict & top culprit',
    shortcut: '⌘E',
    category: 'Verdict',
    feedbackTitle: 'Vibing on Apple M3 Max',
    feedbackDetail: '18% CPU · 46 °C SoC · 9h 12m battery remaining',
  },
  {
    id: 'clipboard-history',
    title: 'Clipboard history',
    subtitle: 'Search recent copies & pinned local snippets',
    shortcut: 'clip',
    category: 'Utility',
    feedbackTitle: 'Clipboard History ready',
    feedbackDetail: '12 local snippets · zero cloud sync',
  },
];

function CommandPaletteCard() {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [keysPressed, setKeysPressed] = useState(false);
  const [lastExecuted, setLastExecuted] = useState<PaletteCommand | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PALETTE_COMMANDS;
    return PALETTE_COMMANDS.filter(
      (cmd) =>
        cmd.title.toLowerCase().includes(q) ||
        cmd.subtitle.toLowerCase().includes(q) ||
        cmd.shortcut.toLowerCase().includes(q) ||
        cmd.category.toLowerCase().includes(q)
    );
  }, [query]);

  const activeIndex = filtered.length > 0 ? Math.min(selectedIndex, filtered.length - 1) : 0;

  const triggerKeycapDemo = useCallback(() => {
    setKeysPressed(true);
    window.setTimeout(() => setKeysPressed(false), 220);
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const executeCommand = useCallback((cmd: PaletteCommand) => {
    setLastExecuted(cmd);
  }, []);

  const handleCardKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      triggerKeycapDemo();
    }
  };

  const handleInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      executeCommand(filtered[activeIndex]);
    } else if (e.key === 'Escape') {
      setQuery('');
      setLastExecuted(null);
    }
  };

  return (
    <GlassSurface
      variant="card"
      interactive
      onKeyDown={handleCardKeyDown}
      className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Command className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>The Deck &amp; Command Palette</span>
          </div>
          <h3 className="headline-tight text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Type to act without losing focus.
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            A non-activating glass cockpit under your menu bar. Press{' '}
            <span className="font-mono text-xs text-[var(--text-primary)]">⌘K</span> or start typing
            to open modules, jump to any Setting, or quit runaway apps.
          </p>
        </div>

        {/* Clickable tactile keycaps */}
        <button
          type="button"
          onClick={triggerKeycapDemo}
          aria-label="Activate Command K palette demo"
          className="inline-flex items-center gap-1.5 cursor-pointer group focus-visible:outline-2 rounded-xl"
        >
          {['⌘', 'K'].map((keyChar) => (
            <motion.kbd
              key={keyChar}
              animate={{
                scale: keysPressed ? 0.93 : 1,
                y: keysPressed ? 1.5 : 0,
              }}
              transition={SNAPPY_SPRING}
              className="inline-flex items-center justify-center min-w-[36px] h-9 px-2.5 rounded-xl text-sm font-semibold text-[var(--text-primary)] bg-[var(--glass-bg-hover)] border border-[var(--hairline)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_3px_0_rgba(0,0,0,0.18)] group-hover:border-[var(--accent-primary)]/50 transition-colors"
            >
              {keyChar}
            </motion.kbd>
          ))}
        </button>
      </div>

      {/* Interactive Palette Mockup */}
      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--hairline)] p-3 sm:p-4 space-y-2.5">
        {/* Search bar */}
        <div className="relative flex items-center gap-2.5 rounded-xl bg-[var(--surface-code)] border border-[var(--hairline)] px-3 py-2.5 focus-within:border-[var(--accent-primary)]/60 transition-colors">
          <Search className="w-4 h-4 text-[var(--text-tertiary)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Filter commands… try “quit”, “awake”, or “clip”"
            aria-label="Filter VibeCheck palette commands"
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear command search"
              className="p-1 rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-mono text-[var(--text-tertiary)] border border-[var(--hairline)] shrink-0">
              ↩ Run
            </span>
          )}
        </div>

        {/* Command list */}
        <div role="listbox" aria-label="Quick commands" className="space-y-1">
          {filtered.length > 0 ? (
            filtered.map((cmd, idx) => {
              const isSelected = idx === activeIndex;
              const isExecuted = lastExecuted?.id === cmd.id;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    setSelectedIndex(idx);
                    executeCommand(cmd);
                  }}
                  className={[
                    'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left cursor-pointer transition-colors active:scale-[0.985]',
                    isSelected
                      ? 'bg-[var(--glass-bg-hover)] border border-[var(--hairline)]'
                      : 'border border-transparent hover:bg-[var(--glass-bg)]',
                  ].join(' ')}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                        {cmd.title}
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--bg-subtle)] text-[var(--text-tertiary)] border border-[var(--hairline)] shrink-0">
                        {cmd.category}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {cmd.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isExecuted ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium dark:text-[#3DE0B5] text-[#096A52]">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                        <span>Ran</span>
                      </span>
                    ) : null}
                    <kbd className="px-2 py-0.5 rounded-md text-[11px] font-mono text-[var(--text-secondary)] bg-[var(--surface-code)] border border-[var(--hairline)]">
                      {isSelected ? '↩' : cmd.shortcut}
                    </kbd>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="px-3 py-5 text-center text-xs text-[var(--text-secondary)]">
              No command matches &ldquo;{query}&rdquo;.{' '}
              <button
                type="button"
                onClick={() => setQuery('')}
                className="underline font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          )}
        </div>

        {/* Live Glass Command Feedback Toast */}
        <AnimatePresence mode="wait" initial={false}>
          {lastExecuted ? (
            <motion.div
              key={lastExecuted.id}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={SNAPPY_SPRING}
              className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 bg-[var(--glass-bg-popover)] border border-[var(--accent-primary)]/40 shadow-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[var(--accent-primary)]/18 dark:text-[#3DE0B5] text-[#096A52] shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {lastExecuted.feedbackTitle}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate tabular-nums">
                    {lastExecuted.feedbackDetail}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastExecuted(null)}
                aria-label="Dismiss command toast"
                className="p-1 rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          ) : (
            <div className="flex items-center justify-between px-1 pt-0.5 text-[11px] text-[var(--text-tertiary)]">
              <span>Click any command or press ↩ to preview deck feedback</span>
              <span className="font-mono">⌘1…⌘0 modules</span>
            </div>
          )}
        </AnimatePresence>
      </div>
    </GlassSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* Card 2: Native IOKit Keep Awake & Call Guard                               */
/* -------------------------------------------------------------------------- */

const HOLD_DURATIONS = [
  { id: '15m', label: '15m', status: 'Awake for 15 min · IOKit assertion active' },
  { id: '1h', label: '1h', status: 'Awake for 1 hour · IOKit assertion active' },
  { id: '4h', label: '4h', status: 'Awake for 4 hours · stops on low battery' },
  { id: 'inf', label: '∞', status: 'Awake indefinitely · until toggled off' },
] as const;

type HoldDurationId = (typeof HOLD_DURATIONS)[number]['id'];

function MacSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={[
        'relative inline-flex items-center w-11 h-6 rounded-full p-0.5 cursor-pointer shrink-0 transition-colors border',
        checked
          ? 'bg-[#3DE0B5] border-[#3DE0B5]/60 dark:bg-[#3DE0B5] dark:border-[#3DE0B5]/50'
          : 'bg-[var(--surface-code)] border-[var(--hairline)]',
      ].join(' ')}
    >
      <motion.span
        initial={false}
        animate={{ x: checked ? 20 : 0 }}
        transition={SNAPPY_SPRING}
        className="block w-5 h-5 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.3)]"
      />
    </button>
  );
}

function KeepAwakeCard() {
  const [keepAwake, setKeepAwake] = useState(true);
  const [duration, setDuration] = useState<HoldDurationId>('1h');
  const [callGuard, setCallGuard] = useState(true);

  const activeDurationObj =
    HOLD_DURATIONS.find((item) => item.id === duration) ?? HOLD_DURATIONS[1];

  const handleSelectDuration = (id: HoldDurationId) => {
    setDuration(id);
    if (!keepAwake) setKeepAwake(true);
  };

  return (
    <GlassSurface
      variant="card"
      interactive
      className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-6"
    >
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <Coffee className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>IOKit Keep Awake &amp; Call Guard</span>
        </div>
        <h3 className="headline-tight text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
          Stays awake when it matters. Quiet on calls.
        </h3>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Native IOKit power assertions with a 350 ms hold dial—plus automatic alert muting when
          your mic or camera is live.
        </p>
      </div>

      {/* Interactive control tray */}
      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--hairline)] p-4 space-y-4">
        {/* Live status readout */}
        <div className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 bg-[var(--surface-code)] border border-[var(--hairline)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={[
                'inline-flex items-center justify-center w-7 h-7 rounded-full shrink-0 transition-colors',
                keepAwake
                  ? 'bg-[var(--accent-primary)]/18 dark:text-[#3DE0B5] text-[#096A52]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]',
              ].join(' ')}
            >
              <Coffee className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--text-primary)] truncate tabular-nums">
                {keepAwake
                  ? `Keeping Mac awake (${activeDurationObj.label})`
                  : 'Idle sleep normal'}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                {keepAwake ? activeDurationObj.status : 'macOS power management in control'}
              </div>
            </div>
          </div>

          <span
            className={[
              'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0',
              keepAwake
                ? 'bg-[var(--accent-primary)]/15 dark:text-[#3DE0B5] text-[#096A52]'
                : 'bg-[var(--bg-subtle)] text-[var(--text-tertiary)]',
            ].join(' ')}
          >
            <span
              className={[
                'w-1.5 h-1.5 rounded-full',
                keepAwake ? 'bg-[var(--accent-primary)]' : 'bg-[var(--text-tertiary)]',
              ].join(' ')}
              aria-hidden="true"
            />
            {keepAwake ? 'Active' : 'Idle'}
          </span>
        </div>

        {/* Keep Awake Switch */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Keep Awake</div>
            <div className="text-xs text-[var(--text-secondary)]">
              Hold cup or press <span className="font-mono text-[11px]">⌃⌥⌘A</span>
            </div>
          </div>
          <MacSwitch
            checked={keepAwake}
            onToggle={() => setKeepAwake((prev) => !prev)}
            label="Toggle Keep Awake"
          />
        </div>

        {/* Hold-Dial Duration Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
            <span>Hold dial duration</span>
            <span className="font-mono">pmset assertion</span>
          </div>
          <div
            role="group"
            aria-label="Keep Awake hold duration"
            className="grid grid-cols-4 gap-1 p-1 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)]"
          >
            {HOLD_DURATIONS.map((item) => {
              const isSelected = duration === item.id && keepAwake;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectDuration(item.id)}
                  aria-pressed={isSelected}
                  className={[
                    'relative py-1.5 rounded-full text-xs font-semibold tabular-nums cursor-pointer transition-colors',
                    isSelected
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="bento-hold-dial-pill"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--accent-primary)]/45 shadow-sm"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Hairline divider */}
        <div className="border-t border-[var(--hairline)] pt-3.5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-2.5 min-w-0">
            <PhoneOff
              className={[
                'w-4 h-4 mt-0.5 shrink-0 transition-colors',
                callGuard ? 'text-[var(--accent-primary)]' : 'text-[var(--text-tertiary)]',
              ].join(' ')}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-sm font-medium text-[var(--text-primary)]">Call Guard</div>
              <div className="text-xs text-[var(--text-secondary)]">
                {callGuard
                  ? 'Holding non-critical alerts when camera/mic active'
                  : 'Mute alerts during camera & mic calls'}
              </div>
            </div>
          </div>
          <MacSwitch
            checked={callGuard}
            onToggle={() => setCallGuard((prev) => !prev)}
            label="Toggle Call Guard"
          />
        </div>
      </div>
    </GlassSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* Card 3: Local AI Agents Telemetry                                          */
/* -------------------------------------------------------------------------- */

interface AgentRow {
  id: string;
  name: string;
  logPath: string;
  accent: string;
  usage24h: string;
  usage7d: string;
  pct24h: number;
  pct7d: number;
  forecast24h: string;
  forecast7d: string;
}

const LOCAL_AGENTS: AgentRow[] = [
  {
    id: 'claude',
    name: 'Claude Code',
    logPath: '~/.claude',
    accent: '#3DE0B5',
    usage24h: '418k',
    usage7d: '2.42M',
    pct24h: 0.74,
    pct7d: 0.68,
    forecast24h: '5h window: on pace until reset',
    forecast7d: 'Weekly: 68% used · resets Sun',
  },
  {
    id: 'codex',
    name: 'Codex',
    logPath: '~/.codex',
    accent: '#36B6F2',
    usage24h: '286k',
    usage7d: '1.68M',
    pct24h: 0.58,
    pct7d: 0.62,
    forecast24h: 'At this pace: runs out ~8:40 PM',
    forecast7d: 'Weekly: on pace until reset',
  },
  {
    id: 'copilot',
    name: 'Copilot CLI',
    logPath: '~/.copilot',
    accent: '#8B6CFF',
    usage24h: '142k',
    usage7d: '890k',
    pct24h: 0.34,
    pct7d: 0.41,
    forecast24h: 'Premium requests: 34% used',
    forecast7d: 'Steady pace · 19d left in cycle',
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    logPath: '~/.local/share/opencode',
    accent: '#3DE0B5',
    usage24h: '94k',
    usage7d: '610k',
    pct24h: 0.24,
    pct7d: 0.29,
    forecast24h: 'Last session ended 12m ago',
    forecast7d: '6 sessions logged locally',
  },
  {
    id: 'antigravity',
    name: 'Antigravity',
    logPath: '~/.gemini/antigravity',
    accent: '#36B6F2',
    usage24h: '312k',
    usage7d: '1.91M',
    pct24h: 0.64,
    pct7d: 0.71,
    forecast24h: 'Active session · Agent Watch on',
    forecast7d: 'Top project: VibeCheck website',
  },
];

function AgentsTelemetryCard() {
  const [windowMode, setWindowMode] = useState<'24H' | '7D'>('24H');
  const [focusedId, setFocusedId] = useState<string>('claude');

  const focusedAgent =
    LOCAL_AGENTS.find((a) => a.id === focusedId) ?? LOCAL_AGENTS[0];
  const totalLabel = windowMode === '24H' ? '1.25M tokens' : '7.51M tokens';

  return (
    <GlassSurface
      variant="card"
      interactive
      className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Bot className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Local AI Agents</span>
          </div>
          <h3 className="headline-tight text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Five local CLIs. Zero cloud.
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Reads local session logs for pace bars, run-out forecasts, and automatic keep-awake
            while agents work.
          </p>
        </div>
      </div>

      {/* Telemetry panel */}
      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--hairline)] p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-medium text-[var(--text-tertiary)]">
              Local log total
            </div>
            <div className="text-base font-semibold text-[var(--text-primary)] tabular-nums">
              {totalLabel}
            </div>
          </div>

          {/* 24H / 7D Toggle */}
          <div
            role="group"
            aria-label="AI Agents time window"
            className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)]"
          >
            {(['24H', '7D'] as const).map((period) => {
              const active = windowMode === period;
              return (
                <button
                  key={period}
                  type="button"
                  onClick={() => setWindowMode(period)}
                  aria-pressed={active}
                  className={[
                    'relative px-3 py-1 rounded-full text-xs font-semibold tabular-nums cursor-pointer transition-colors',
                    active
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {active ? (
                    <motion.span
                      layoutId="bento-agents-window-pill"
                      transition={SNAPPY_SPRING}
                      className="absolute inset-0 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--hairline)]"
                    />
                  ) : null}
                  <span className="relative z-10">{period}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5 CLI Token Pace Bars */}
        <div className="space-y-2">
          {LOCAL_AGENTS.map((agent) => {
            const isHovered = focusedId === agent.id;
            const pct = windowMode === '24H' ? agent.pct24h : agent.pct7d;
            const usage = windowMode === '24H' ? agent.usage24h : agent.usage7d;
            return (
              <button
                key={agent.id}
                type="button"
                onMouseEnter={() => setFocusedId(agent.id)}
                onFocus={() => setFocusedId(agent.id)}
                onClick={() => setFocusedId(agent.id)}
                className={[
                  'w-full text-left rounded-xl px-2.5 py-2 cursor-pointer transition-colors border',
                  isHovered
                    ? 'bg-[var(--glass-bg-hover)] border-[var(--hairline)]'
                    : 'bg-transparent border-transparent hover:bg-[var(--glass-bg)]',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="font-medium text-[var(--text-primary)]">{agent.name}</span>
                  <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                    {usage}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--surface-code)] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ scaleX: pct }}
                    transition={APPLE_SPRING}
                    style={{
                      transformOrigin: 'left center',
                      backgroundColor: agent.accent,
                    }}
                    className="h-full w-full rounded-full"
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Live run-out forecast footer */}
        <div className="rounded-xl px-3 py-2 bg-[var(--surface-code)] border border-[var(--hairline)] flex items-center justify-between gap-2 text-[11px]">
          <span className="font-mono text-[var(--text-tertiary)] truncate">
            {focusedAgent.logPath}
          </span>
          <span className="font-medium text-[var(--text-primary)] text-right tabular-nums shrink-0">
            {windowMode === '24H' ? focusedAgent.forecast24h : focusedAgent.forecast7d}
          </span>
        </div>
      </div>
    </GlassSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* Card 4: Plain-English Smart Alerts                                         */
/* -------------------------------------------------------------------------- */

const SIMULATED_CPU_NOW = 72;

function SmartAlertsCard() {
  const [threshold, setThreshold] = useState(82);

  const severity = useMemo(() => {
    if (threshold < 70) {
      return {
        label: 'Mint · Sensitive',
        color: '#3DE0B5',
        badgeClass: 'bg-[#3DE0B5]/15 dark:text-[#3DE0B5] text-[#096A52] border-[#3DE0B5]/35',
        gradient: 'linear-gradient(90deg, #3DE0B5 0%, #36B6F2 100%)',
      };
    }
    if (threshold <= 85) {
      return {
        label: 'Amber · Balanced',
        color: '#FFC542',
        badgeClass: 'bg-[#FFC542]/16 dark:text-[#FFC542] text-[#8A5400] border-[#FFC542]/40',
        gradient: 'linear-gradient(90deg, #3DE0B5 0%, #FFC542 100%)',
      };
    }
    return {
      label: 'Coral · High load',
      color: '#FF5E6C',
      badgeClass: 'bg-[#FF5E6C]/15 dark:text-[#FF5E6C] text-[#B31D2F] border-[#FF5E6C]/40',
      gradient: 'linear-gradient(90deg, #3DE0B5 0%, #FFC542 56%, #FF5E6C 100%)',
    };
  }, [threshold]);

  const sliderFraction = (threshold - 50) / (98 - 50);
  const nowMarkerPct = ((SIMULATED_CPU_NOW - 50) / (98 - 50)) * 100;
  const wouldTrigger = SIMULATED_CPU_NOW >= threshold;

  return (
    <GlassSurface
      variant="card"
      interactive
      className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6"
    >
      <div className="space-y-2 max-w-xl">
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          <Bell className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Plain-English Smart Alerts</span>
        </div>
        <h3 className="headline-tight text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
          Alert rules written as sentences.
        </h3>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Drag thresholds with live sensor gauges—plus built-in smart alerts for memory leaks,
          thermal throttling, slow chargers, and finished AI agent runs.
        </p>
      </div>

      {/* Interactive Sentence & Liquid Glass Slider */}
      <div className="rounded-2xl bg-[var(--bg-subtle)] border border-[var(--hairline)] p-5 space-y-5">
        {/* Live Sentence Rule */}
        <div className="flex flex-wrap items-center gap-2 text-base sm:text-lg font-medium text-[var(--text-secondary)] leading-snug">
          <span>Alert when</span>
          <span className="inline-flex items-center px-3 py-1 rounded-xl text-sm sm:text-base font-semibold text-[var(--text-primary)] bg-[var(--glass-bg-hover)] border border-[var(--hairline)]">
            CPU
          </span>
          <span>exceeds</span>
          <span
            className={[
              'inline-flex items-center px-3 py-1 rounded-xl text-sm sm:text-base font-bold tabular-nums border transition-colors',
              severity.badgeClass,
            ].join(' ')}
          >
            {threshold}%
          </span>
          <span>for</span>
          <span className="inline-flex items-center px-3 py-1 rounded-xl text-sm sm:text-base font-semibold text-[var(--text-primary)] bg-[var(--glass-bg-hover)] border border-[var(--hairline)] tabular-nums">
            30s
          </span>
        </div>

        {/* Liquid Glass Gauge + Range Slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)] tabular-nums">
              Live reading:{' '}
              <strong className="font-semibold text-[var(--text-primary)]">
                Now {SIMULATED_CPU_NOW}%
              </strong>
            </span>
            <span
              className={[
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-colors',
                wouldTrigger
                  ? 'bg-[#FF5E6C]/15 dark:text-[#FF5E6C] text-[#B31D2F] border-[#FF5E6C]/40'
                  : severity.badgeClass,
              ].join(' ')}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: wouldTrigger ? '#FF5E6C' : severity.color }}
                aria-hidden="true"
              />
              {wouldTrigger ? 'Rule triggered (Now ≥ threshold)' : severity.label}
            </span>
          </div>

          {/* Interactive Slider Track */}
          <div className="relative h-10 flex items-center select-none">
            {/* Glass rail */}
            <div className="relative w-full h-3 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)] overflow-hidden shadow-inner">
              <motion.div
                initial={false}
                animate={{ scaleX: Math.max(0.02, sliderFraction) }}
                transition={SNAPPY_SPRING}
                style={{
                  transformOrigin: 'left center',
                  background: severity.gradient,
                }}
                className="h-full w-full rounded-full"
              />
            </div>

            {/* Live "Now 72%" hairline marker */}
            <div
              style={{ left: `${nowMarkerPct}%` }}
              className="pointer-events-none absolute top-1 bottom-1 w-0.5 -translate-x-1/2 rounded-full bg-[var(--text-primary)]/70"
              aria-hidden="true"
            />

            {/* Liquid Glass Thumb */}
            <div
              style={{ left: `${sliderFraction * 100}%`, borderColor: severity.color }}
              className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white dark:bg-[#F5F7FF] border-2 shadow-[0_4px_14px_rgba(0,0,0,0.35)] transition-colors"
              aria-hidden="true"
            >
              <span
                className="block w-2 h-2 rounded-full mx-auto mt-1.5"
                style={{ backgroundColor: severity.color }}
              />
            </div>

            {/* Accessible Native Range Input */}
            <input
              type="range"
              min={50}
              max={98}
              step={1}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              aria-label="CPU alert threshold percentage"
              aria-valuetext={`${threshold}% CPU`}
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
            <span>50% Mint</span>
            <span>75% Amber</span>
            <span>98% Coral</span>
          </div>
        </div>

        {/* Presets & Built-in Smart Alert Chips */}
        <div className="pt-2 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { val: 64, label: '64% Quiet' },
              { val: 82, label: '82% Balanced' },
              { val: 92, label: '92% Critical' },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => setThreshold(preset.val)}
                className={[
                  'px-2.5 py-1 rounded-full text-[11px] font-medium tabular-nums cursor-pointer transition-colors border',
                  threshold === preset.val
                    ? 'bg-[var(--glass-bg-hover)] text-[var(--text-primary)] border-[var(--accent-primary)]/45'
                    : 'bg-transparent text-[var(--text-secondary)] border-[var(--hairline)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-tertiary)]">
            <span className="px-2 py-0.5 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)]">
              Memory leak +1 GB
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)]">
              Throttling 5m+
            </span>
          </div>
        </div>
      </div>
    </GlassSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* Card 5: 11 Native Modules + AD/BS Calendar                                 */
/* -------------------------------------------------------------------------- */

function getModuleIcon(id: string): ReactNode {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (id) {
    case 'cpu':
      return <Cpu className={cls} aria-hidden="true" />;
    case 'gpu':
      return <Layers className={cls} aria-hidden="true" />;
    case 'memory':
      return <MemoryStick className={cls} aria-hidden="true" />;
    case 'network':
      return <Wifi className={cls} aria-hidden="true" />;
    case 'disk':
      return <HardDrive className={cls} aria-hidden="true" />;
    case 'sensors':
      return <Thermometer className={cls} aria-hidden="true" />;
    case 'battery':
      return <BatteryCharging className={cls} aria-hidden="true" />;
    case 'agents':
      return <Bot className={cls} aria-hidden="true" />;
    case 'weather':
      return <CloudSun className={cls} aria-hidden="true" />;
    case 'date-time':
      return <Calendar className={cls} aria-hidden="true" />;
    case 'to-do':
      return <CheckSquare className={cls} aria-hidden="true" />;
    default:
      return <Sparkles className={cls} aria-hidden="true" />;
  }
}

function ModulesShowcaseCard({ modules }: { modules: ModuleItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const safeModules = modules.length > 0 ? modules : [];
  const activeMod = safeModules[activeIndex] ?? safeModules[0];

  const handlePrev = () => {
    if (safeModules.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + safeModules.length) % safeModules.length);
  };

  const handleNext = () => {
    if (safeModules.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % safeModules.length);
  };

  if (!activeMod) return null;

  return (
    <GlassSurface
      variant="card"
      interactive
      className="lg:col-span-12 p-6 sm:p-8 flex flex-col gap-6"
    >
      {/* Top Row: Heading + Step Counter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>{safeModules.length} Native Modules + Unified AD / Nepali BS Calendar</span>
          </div>
          <h3 className="headline-tight text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Every monitor shares one calm rhythm.
          </h3>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Turn any module on or off in Settings. Big number first, live scrubbable chart next,
            folded culprits underneath—plus an offline-first Gregorian &amp; Bikram Sambat calendar.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start sm:self-end shrink-0">
          <span className="text-xs font-mono text-[var(--text-tertiary)] tabular-nums">
            {String(activeIndex + 1).padStart(2, '0')} / {String(safeModules.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous module"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors active:scale-[0.96]"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next module"
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors active:scale-[0.96]"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 11-Module Interactive Pill Switcher */}
      <div
        role="tablist"
        aria-label="VibeCheck modules"
        className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--hairline)]"
      >
        {safeModules.map((mod, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`module-panel-${mod.id}`}
              id={`module-tab-${mod.id}`}
              onClick={() => setActiveIndex(idx)}
              className={[
                'relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors',
                isSelected
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              ].join(' ')}
            >
              {isSelected ? (
                <motion.span
                  layoutId="bento-module-active-pill"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-xl bg-[var(--glass-bg-hover)] border border-[var(--accent-primary)]/45 shadow-sm"
                />
              ) : null}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <span style={{ color: isSelected ? mod.accent : undefined }}>
                  {getModuleIcon(mod.id)}
                </span>
                <span>{mod.name}</span>
                {mod.id === 'date-time' ? (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-code)] text-[var(--text-tertiary)]">
                    AD+BS
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Module Detail + Liquid Glass Screenshot Viewport */}
      <div
        role="tabpanel"
        id={`module-panel-${activeMod.id}`}
        aria-labelledby={`module-tab-${activeMod.id}`}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        {/* Left: Description & Menu Bar Summary */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeMod.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={APPLE_SPRING}
            className="lg:col-span-5 space-y-4"
          >
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-secondary)]">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: activeMod.accent }}
                aria-hidden="true"
              />
              <span>{activeMod.shortTag}</span>
            </div>

            <h4 className="headline-tight text-2xl font-bold text-[var(--text-primary)]">
              {activeMod.name}
            </h4>

            <div className="rounded-xl p-3.5 bg-[var(--surface-code)] border border-[var(--hairline)] space-y-1">
              <div className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-tertiary)]">
                In your menu bar
              </div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                {activeMod.menuBar}
              </div>
            </div>

            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              {activeMod.detail.charAt(0).toUpperCase() + activeMod.detail.slice(1)}.
            </p>

            {activeMod.id === 'date-time' ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {['BS 2000–2099', 'ने / EN Script', 'Nepal Holidays', 'BS ⇄ AD Converter'].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--bg-subtle)] border border-[var(--hairline)] text-[var(--text-secondary)]"
                    >
                      {tag}
                    </span>
                  )
                )}
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Right: Authentic VibeCheck Screenshot in Liquid Glass Frame */}
        <div className="lg:col-span-7">
          <div className="relative rounded-2xl bg-[var(--bg-subtle)] border border-[var(--hairline)] p-4 sm:p-6 overflow-hidden min-h-[260px] sm:min-h-[340px] flex items-center justify-center">
            {/* Subtle radial highlight behind popover screenshot */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                background: `radial-gradient(65% 65% at 50% 45%, ${activeMod.accent}26 0%, transparent 72%)`,
              }}
            />

            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={`${activeMod.id}-${activeMod.image}`}
                initial={{ opacity: 0, y: 10, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={APPLE_SPRING}
                className="relative z-10 m-0 flex flex-col items-center gap-3 w-full"
              >
                <img
                  src={activeMod.image}
                  alt={activeMod.alt}
                  loading="lazy"
                  decoding="async"
                  className="max-h-[310px] w-auto max-w-full rounded-xl object-contain shadow-[0_22px_54px_-16px_rgba(0,0,0,0.48)] ring-1 ring-black/10 dark:ring-white/10"
                />
                <figcaption className="text-[11px] text-[var(--text-tertiary)] text-center">
                  Authentic macOS capture · {activeMod.name}
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </GlassSurface>
  );
}

/* -------------------------------------------------------------------------- */
/* Main BentoGrid Section                                                     */
/* -------------------------------------------------------------------------- */

export function BentoGrid({ siteData }: BentoGridProps) {
  return (
    <section
      id="features"
      aria-labelledby="bento-features-heading"
      className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 sm:pt-10 scroll-mt-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={APPLE_SPRING}
        className="max-w-2xl mb-10 sm:mb-12 space-y-3"
      >
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[var(--glass-bg-pill)] border border-[var(--hairline)] text-[var(--text-secondary)]">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <span>Interactive Capabilities</span>
        </div>
        <h2
          id="bento-features-heading"
          className="headline-tight text-3xl sm:text-4xl font-bold text-[var(--text-primary)] [text-wrap:balance]"
        >
          Calm on the surface. Precise underneath.
        </h2>
        <p className="text-base text-[var(--text-secondary)] leading-relaxed [text-wrap:pretty]">
          Every control below works like the macOS app. Try the{' '}
          <span className="font-mono text-sm text-[var(--text-primary)]">⌘K</span> palette, hold
          dial, local AI agent bars, alert slider, and all eleven native modules.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Row 1: 7 + 5 */}
        <CommandPaletteCard />
        <KeepAwakeCard />

        {/* Row 2: 5 + 7 */}
        <AgentsTelemetryCard />
        <SmartAlertsCard />

        {/* Row 3: 12 */}
        <ModulesShowcaseCard modules={siteData.modules} />
      </div>
    </section>
  );
}

export default BentoGrid;
