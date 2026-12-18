import { AnimatePresence, motion } from 'framer-motion';
import {
  BatteryCharging,
  Bot,
  Check,
  Coffee,
  Cpu,
  MemoryStick,
  Mic,
  MicOff,
  Power,
  ShieldCheck,
  MousePointerClick,
  Wifi,
} from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { EASE_ENTER, EASE_QUICK } from '../../lib/motion';
import { GlassSurface } from '../ui/GlassSurface';
import { VibeMark } from '../ui/VibeMark';

export type DemoVibeState = 'vibing' | 'mid' | 'cooked';
type DeckModuleTab = 'cpu' | 'memory' | 'agents' | 'battery';

interface ProcessRow {
  name: string;
  meta: string;
  value: string;
  ratio: number;
  tone?: 'normal' | 'mid' | 'cooked' | 'mint';
}

interface ModuleSnapshot {
  headline: string;
  unit: string;
  subtitle: string;
  accentTone: 'mint' | 'mid' | 'cooked';
  bars: number[];
  rows: ProcessRow[];
}

interface VibeScenario {
  label: string;
  activeApp: string;
  culpritBadge: string | null;
  ringArc: number; // fraction of 310deg ring filled (1, 0.67, 0.36)
  verdict: string;
  verdictSub: string;
  fixAction: { label: string; doneMessage: string } | null;
  defaultTab: DeckModuleTab;
  modules: Record<DeckModuleTab, ModuleSnapshot>;
}

const VIBE_SCENARIOS: Record<DemoVibeState, VibeScenario> = {
  vibing: {
    label: 'Vibing',
    activeApp: 'Finder',
    culpritBadge: null,
    ringArc: 1,
    verdict: 'Vibing — all quiet on Apple M3 Max',
    verdictSub: 'Chrome is the loudest at 11% CPU · 46 °C · fans silent',
    fixAction: null,
    defaultTab: 'cpu',
    modules: {
      cpu: {
        headline: '14%',
        unit: 'total load',
        subtitle: 'P-cores idle · E-cores 11% · load 1.42',
        accentTone: 'mint',
        bars: [18, 16, 15, 19, 14, 13, 15, 14, 12, 14, 15, 14],
        rows: [
          { name: 'Google Chrome', meta: '+12 helpers folded', value: '11.2%', ratio: 0.24, tone: 'mint' },
          { name: 'WindowServer', meta: '120 Hz ProMotion', value: '4.8%', ratio: 0.14, tone: 'normal' },
          { name: 'VibeCheck', meta: 'Native SwiftUI', value: '0.3%', ratio: 0.04, tone: 'mint' },
        ],
      },
      memory: {
        headline: '52%',
        unit: '33.4 / 64 GB',
        subtitle: 'Normal pressure · 0 B swap · 14.2 GB cached',
        accentTone: 'mint',
        bars: [48, 49, 50, 50, 51, 51, 52, 52, 51, 52, 52, 52],
        rows: [
          { name: 'Google Chrome', meta: '18 tabs · stable', value: '4.1 GB', ratio: 0.36, tone: 'normal' },
          { name: 'Xcode', meta: 'Idle workspace', value: '3.2 GB', ratio: 0.28, tone: 'normal' },
          { name: 'VibeCheck', meta: 'Menu bar cockpit', value: '13 MB', ratio: 0.03, tone: 'mint' },
        ],
      },
      agents: {
        headline: '1.8M',
        unit: 'tokens today',
        subtitle: 'Local logs only · On pace to last until reset',
        accentTone: 'mint',
        bars: [22, 34, 48, 30, 56, 62, 40, 28, 44, 52, 36, 42],
        rows: [
          { name: 'Claude Code', meta: '5h window · 38% used', value: '1.1M tok', ratio: 0.38, tone: 'mint' },
          { name: 'Codex CLI', meta: 'On pace · 1 active', value: '460K tok', ratio: 0.26, tone: 'normal' },
          { name: 'Antigravity', meta: 'Local session · idle', value: '240K tok', ratio: 0.18, tone: 'normal' },
        ],
      },
      battery: {
        headline: '88%',
        unit: '11h 20m left',
        subtitle: '7.4 W draw · 98% max capacity · 64 cycles',
        accentTone: 'mint',
        bars: [96, 95, 94, 93, 92, 91, 91, 90, 90, 89, 89, 88],
        rows: [
          { name: 'Google Chrome', meta: 'Energy leader today', value: '4.2 Wh', ratio: 0.34, tone: 'normal' },
          { name: 'Display', meta: 'Built-in XDR · 55%', value: '2.9 Wh', ratio: 0.24, tone: 'normal' },
          { name: 'AirPods Pro', meta: 'Bluetooth accessory', value: '94%', ratio: 0.94, tone: 'mint' },
        ],
      },
    },
  },
  mid: {
    label: 'Mid',
    activeApp: 'Xcode',
    culpritBadge: 'CPU 96%',
    ringArc: 0.67,
    verdict: 'Kinda mid: Xcode is loudest at 140% CPU',
    verdictSub: 'Sustained compile spike for 2m · 79 °C · 2,400 RPM',
    fixAction: {
      label: 'Quit Culprit',
      doneMessage: 'Quit Xcode build helpers — your Mac is back to Vibing.',
    },
    defaultTab: 'cpu',
    modules: {
      cpu: {
        headline: '96%',
        unit: '140% Xcode',
        subtitle: 'P-cores saturated · Thermal fair · 79 °C SoC',
        accentTone: 'mid',
        bars: [34, 48, 62, 75, 86, 92, 94, 91, 95, 97, 96, 96],
        rows: [
          { name: 'Xcode', meta: '+4 swift-frontend helpers', value: '140.2%', ratio: 0.92, tone: 'mid' },
          { name: 'SourceKitService', meta: 'Indexing workspace', value: '38.4%', ratio: 0.44, tone: 'mid' },
          { name: 'Simulator', meta: 'iPhone 16 Pro · Metal', value: '14.6%', ratio: 0.22, tone: 'normal' },
        ],
      },
      memory: {
        headline: '74%',
        unit: '47.4 / 64 GB',
        subtitle: 'Elevated pressure · 1.2 GB swap · growing',
        accentTone: 'mid',
        bars: [54, 58, 61, 64, 67, 69, 71, 72, 73, 74, 74, 74],
        rows: [
          { name: 'Xcode', meta: '+6 helpers · +1.4 GB/hr', value: '12.8 GB', ratio: 0.78, tone: 'mid' },
          { name: 'Simulator', meta: 'iOS 19 runtime', value: '6.2 GB', ratio: 0.46, tone: 'normal' },
          { name: 'Google Chrome', meta: '24 tabs open', value: '5.1 GB', ratio: 0.38, tone: 'normal' },
        ],
      },
      agents: {
        headline: '3.2M',
        unit: 'tokens today',
        subtitle: 'Claude 5h window · At this pace runs out ~7:03 PM',
        accentTone: 'mid',
        bars: [35, 42, 58, 64, 78, 84, 72, 68, 76, 82, 86, 79],
        rows: [
          { name: 'Claude Code', meta: '5h window · 76% used', value: '2.1M tok', ratio: 0.76, tone: 'mid' },
          { name: 'Codex CLI', meta: '2 sessions working', value: '740K tok', ratio: 0.48, tone: 'normal' },
          { name: 'Copilot CLI', meta: 'On pace · reset 6h', value: '360K tok', ratio: 0.24, tone: 'mint' },
        ],
      },
      battery: {
        headline: '64%',
        unit: '3h 45m left',
        subtitle: '29.6 W draw · faster drain during build',
        accentTone: 'mid',
        bars: [78, 76, 75, 73, 72, 70, 69, 68, 67, 66, 65, 64],
        rows: [
          { name: 'Xcode', meta: '18.4 W right now', value: '14.6 Wh', ratio: 0.82, tone: 'mid' },
          { name: 'Simulator', meta: 'GPU active', value: '5.8 Wh', ratio: 0.36, tone: 'normal' },
          { name: 'Display', meta: 'Built-in XDR · 70%', value: '3.6 Wh', ratio: 0.26, tone: 'normal' },
        ],
      },
    },
  },
  cooked: {
    label: 'Cooked',
    activeApp: 'Terminal',
    culpritBadge: 'RAM 94%',
    ringArc: 0.36,
    verdict: 'Cooked: Vite dev server & Docker using 94% RAM',
    verdictSub: 'Critical memory pressure · 6.4 GB swap · 92 °C SoC',
    fixAction: {
      label: 'Stop Dev Server',
      doneMessage: 'Stopped port :5173 dev server & reclaimed 16.4 GB RAM.',
    },
    defaultTab: 'memory',
    modules: {
      cpu: {
        headline: '91%',
        unit: 'throttling',
        subtitle: 'Thermal warning · 92 °C SoC · 4,850 RPM',
        accentTone: 'cooked',
        bars: [58, 66, 74, 82, 88, 92, 95, 93, 94, 92, 91, 91],
        rows: [
          { name: 'Docker Desktop', meta: 'com.docker.virtualization', value: '164.0%', ratio: 0.94, tone: 'cooked' },
          { name: 'node (vite)', meta: 'Port :5173 · watcher loop', value: '88.5%', ratio: 0.68, tone: 'cooked' },
          { name: 'mds_stores', meta: 'Spotlight re-indexing', value: '24.2%', ratio: 0.28, tone: 'mid' },
        ],
      },
      memory: {
        headline: '94%',
        unit: '60.2 / 64 GB',
        subtitle: 'Critical pressure · 6.4 GB swap · leak alert',
        accentTone: 'cooked',
        bars: [64, 70, 75, 79, 83, 86, 89, 91, 92, 93, 94, 94],
        rows: [
          { name: 'Docker Desktop', meta: '+6 containers · +2.8 GB/hr', value: '11.8 GB', ratio: 0.92, tone: 'cooked' },
          { name: 'node (vite)', meta: 'Port :5173 · dev server', value: '4.6 GB', ratio: 0.72, tone: 'cooked' },
          { name: 'Google Chrome', meta: '31 tabs · 2.4 GB compressed', value: '7.4 GB', ratio: 0.56, tone: 'mid' },
        ],
      },
      agents: {
        headline: '4.9M',
        unit: 'tokens today',
        subtitle: 'Claude 5h window at 93% · runs out ~24m',
        accentTone: 'cooked',
        bars: [44, 56, 68, 72, 82, 88, 92, 94, 96, 95, 93, 94],
        rows: [
          { name: 'Claude Code', meta: '5h window · 93% used', value: '3.4M tok', ratio: 0.93, tone: 'cooked' },
          { name: 'OpenCode', meta: 'Active build loop', value: '980K tok', ratio: 0.64, tone: 'mid' },
          { name: 'Antigravity', meta: '2 parallel sessions', value: '520K tok', ratio: 0.42, tone: 'normal' },
        ],
      },
      battery: {
        headline: '21%',
        unit: '1h 08m left',
        subtitle: '48.2 W draw · slow USB-C charger warning',
        accentTone: 'cooked',
        bars: [44, 41, 39, 36, 34, 32, 30, 28, 26, 24, 22, 21],
        rows: [
          { name: 'Docker Desktop', meta: '27.4 W right now', value: '24.2 Wh', ratio: 0.94, tone: 'cooked' },
          { name: 'node (vite)', meta: 'Unthrottled watcher', value: '11.6 Wh', ratio: 0.68, tone: 'cooked' },
          { name: 'Thermal Fan', meta: 'Dual fans · 4,850 RPM', value: '3.8 Wh', ratio: 0.44, tone: 'mid' },
        ],
      },
    },
  },
};

const STATE_ORDER: DemoVibeState[] = ['vibing', 'mid', 'cooked'];

const MODULE_TABS: Array<{ id: DeckModuleTab; label: string; icon: typeof Cpu }> = [
  { id: 'cpu', label: 'CPU', icon: Cpu },
  { id: 'memory', label: 'Memory', icon: MemoryStick },
  { id: 'agents', label: 'AI Agents', icon: Bot },
  { id: 'battery', label: 'Battery', icon: BatteryCharging },
];

function formatMacClock(date: Date): string {
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const time = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${weekday} ${time}`;
}

function MenuBarVibeRing({
  state,
  recovering,
  isDark,
}: {
  state: DemoVibeState;
  recovering: boolean;
  isDark: boolean;
}) {
  const scenario = VIBE_SCENARIOS[state];
  const radius = 6.2;
  const circumference = 2 * Math.PI * radius;
  const fullArc = circumference * (310 / 360);
  const activeArc = fullArc * scenario.ringArc;

  const strokeColor =
    state === 'vibing'
      ? isDark
        ? '#F5F7FF'
        : '#111428'
      : state === 'mid'
        ? isDark
          ? '#FFC542'
          : '#C47A00'
        : isDark
          ? '#FF5E6C'
          : '#D92D40';

  const trackColor = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(17,20,40,0.16)';

  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 18 18"
      fill="none"
      aria-hidden="true"
      className="shrink-0 overflow-visible"
    >
      {/* Subtle 310° background track */}
      <circle
        cx="9"
        cy="9"
        r={radius}
        stroke={trackColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeDasharray={`${fullArc} ${circumference}`}
        transform="rotate(-115 9 9)"
      />
      {/* Animated Vibe Ring arc */}
      <motion.circle
        cx="9"
        cy="9"
        r={radius}
        stroke={recovering ? (isDark ? '#3DE0B5' : '#0D8C6D') : strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        transform="rotate(-115 9 9)"
        initial={false}
        animate={{
          strokeDasharray: `${activeArc} ${circumference}`,
        }}
        transition={EASE_ENTER}
      />
      {/* Center knob dot / recovery checkmark sweep */}
      <AnimatePresence mode="wait" initial={false}>
        {recovering ? (
          <motion.path
            key="check-sweep"
            d="M6.2 9.2 L8.1 11.1 L12.0 6.8"
            stroke={isDark ? '#3DE0B5' : '#0D8C6D'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          />
        ) : (
          <motion.circle
            key="knob"
            cx="9"
            cy="9"
            r="2.2"
            fill={strokeColor}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={EASE_QUICK}
          />
        )}
      </AnimatePresence>
    </svg>
  );
}

export interface MacMenuBarDemoProps {
  /** When given, the demo follows this state instead of its own */
  state?: DemoVibeState;
  onStateChange?: (state: DemoVibeState) => void;
  /** Hide the built-in Vibing / Mid / Cooked switch when something else controls the state */
  hideStateSwitcher?: boolean;
  /** Optional interactive slot rendered on the left desktop area (e.g., floating HeroRing) */
  leftSlot?: ReactNode;
}

export function MacMenuBarDemo({
  state,
  onStateChange,
  hideStateSwitcher = false,
  leftSlot,
}: MacMenuBarDemoProps = {}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const popoverId = useId();

  const [internalState, setInternalState] = useState<DemoVibeState>('vibing');
  const vibeState = state ?? internalState;
  const setVibeState = useCallback(
    (next: DemoVibeState) => {
      if (onStateChange) onStateChange(next);
      if (state === undefined) setInternalState(next);
    },
    [onStateChange, state],
  );
  const [popoverOpen, setPopoverOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<DeckModuleTab>('cpu');
  const [keepAwake, setKeepAwake] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [ringHovered, setRingHovered] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
  const [clockLabel, setClockLabel] = useState(() => 'Thu 9:41 AM');

  const ringBtnRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const recoveryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setClockLabel(formatMacClock(new Date()));
    const interval = window.setInterval(() => {
      setClockLabel(formatMacClock(new Date()));
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    return () => {
      if (recoveryTimerRef.current !== null) {
        window.clearTimeout(recoveryTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!popoverOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const activeEl = document.activeElement;
        const focusInside = popoverRef.current?.contains(activeEl) ?? false;
        setPopoverOpen(false);
        if (focusInside) {
          window.requestAnimationFrame(() => ringBtnRef.current?.focus());
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [popoverOpen]);

  const handleSelectState = useCallback((next: DemoVibeState) => {
    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
      recoveryTimerRef.current = null;
    }
    setIsRecovering(false);
    setRecoveryNotice(null);
    setVibeState(next);
    setActiveTab(VIBE_SCENARIOS[next].defaultTab);
  }, [setVibeState]);

  // Follow state changes that come from outside (the hero ring)
  useEffect(() => {
    setActiveTab(VIBE_SCENARIOS[vibeState].defaultTab);
  }, [vibeState]);

  const handleFixCulprit = useCallback(() => {
    const fix = VIBE_SCENARIOS[vibeState].fixAction;
    if (!fix) return;

    setVibeState('vibing');
    setActiveTab('cpu');
    setIsRecovering(true);
    setRecoveryNotice(fix.doneMessage);

    if (recoveryTimerRef.current !== null) {
      window.clearTimeout(recoveryTimerRef.current);
    }
    recoveryTimerRef.current = window.setTimeout(() => {
      setIsRecovering(false);
    }, 1800);
  }, [vibeState, setVibeState]);

  const scenario = VIBE_SCENARIOS[vibeState];
  const currentModule = scenario.modules[activeTab];

  const toneColorVar = (tone?: 'normal' | 'mid' | 'cooked' | 'mint') => {
    if (tone === 'cooked') return 'var(--accent-cooked)';
    if (tone === 'mid') return 'var(--accent-mid)';
    if (tone === 'mint') return 'var(--accent-primary)';
    return isDark ? 'rgba(245, 247, 255, 0.42)' : 'rgba(17, 20, 40, 0.34)';
  };

  const stateDotColor = (s: DemoVibeState) => {
    if (s === 'vibing') return 'var(--accent-primary)';
    if (s === 'mid') return 'var(--accent-mid)';
    return 'var(--accent-cooked)';
  };

  const stageWallpaper = (() => {
    if (isDark) {
      if (vibeState === 'mid') {
        return [
          'radial-gradient(64% 76% at 16% 24%, rgba(255, 197, 66, 0.25) 0%, transparent 66%)',
          'radial-gradient(58% 68% at 84% 78%, rgba(245, 158, 11, 0.22) 0%, transparent 68%)',
          'radial-gradient(52% 60% at 62% 14%, rgba(139, 108, 255, 0.16) 0%, transparent 64%)',
          'linear-gradient(180deg, #0D0E19 0%, #070912 100%)',
        ].join(', ');
      }
      if (vibeState === 'cooked') {
        return [
          'radial-gradient(66% 76% at 18% 26%, rgba(255, 94, 108, 0.28) 0%, transparent 66%)',
          'radial-gradient(58% 68% at 82% 76%, rgba(225, 29, 72, 0.24) 0%, transparent 68%)',
          'radial-gradient(50% 60% at 64% 14%, rgba(139, 108, 255, 0.16) 0%, transparent 64%)',
          'linear-gradient(180deg, #130B12 0%, #070810 100%)',
        ].join(', ');
      }
      return [
        'radial-gradient(66% 76% at 16% 24%, rgba(61, 224, 181, 0.26) 0%, transparent 66%)',
        'radial-gradient(58% 70% at 84% 18%, rgba(54, 182, 242, 0.22) 0%, transparent 64%)',
        'radial-gradient(62% 74% at 66% 88%, rgba(139, 108, 255, 0.24) 0%, transparent 68%)',
        'linear-gradient(180deg, #090D1A 0%, #070912 100%)',
      ].join(', ');
    }

    if (vibeState === 'mid') {
      return [
        'radial-gradient(62% 74% at 18% 24%, rgba(251, 191, 36, 0.30) 0%, transparent 66%)',
        'radial-gradient(58% 68% at 82% 76%, rgba(245, 158, 11, 0.22) 0%, transparent 66%)',
        'radial-gradient(52% 62% at 68% 18%, rgba(56, 189, 248, 0.16) 0%, transparent 64%)',
        'linear-gradient(180deg, #F6F2EA 0%, #E7E6EE 100%)',
      ].join(', ');
    }
    if (vibeState === 'cooked') {
      return [
        'radial-gradient(64% 74% at 20% 24%, rgba(244, 63, 94, 0.24) 0%, transparent 66%)',
        'radial-gradient(58% 68% at 82% 76%, rgba(251, 113, 133, 0.22) 0%, transparent 66%)',
        'radial-gradient(52% 62% at 68% 18%, rgba(167, 139, 250, 0.16) 0%, transparent 64%)',
        'linear-gradient(180deg, #F7ECEE 0%, #EAE4EC 100%)',
      ].join(', ');
    }
    return [
      'radial-gradient(62% 74% at 18% 24%, rgba(61, 224, 181, 0.26) 0%, transparent 66%)',
      'radial-gradient(58% 68% at 82% 20%, rgba(54, 182, 242, 0.24) 0%, transparent 64%)',
      'radial-gradient(60% 72% at 64% 88%, rgba(139, 108, 255, 0.20) 0%, transparent 68%)',
      'linear-gradient(180deg, #EAF0F8 0%, #DCE4F2 100%)',
    ].join(', ');
  })();

  return (
    <div className="w-full max-w-6xl mx-auto">
      {/* Interactive State Switcher / Quiet Hint Bar */}
      <div
        className={[
          'flex flex-col sm:flex-row items-center gap-3 mb-3.5 px-1',
          hideStateSwitcher ? 'justify-end' : 'justify-between',
        ].join(' ')}
      >
        {!hideStateSwitcher ? (
          <div
            role="tablist"
            aria-label="Simulate Mac health state"
            className="liquid-glass liquid-glass--pill inline-flex items-center p-1 gap-0.5"
          >
            {STATE_ORDER.map((stateKey) => {
              const selected = vibeState === stateKey;
              return (
                <button
                  key={stateKey}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectState(stateKey)}
                  className={[
                    'relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium cursor-pointer transition-colors active:scale-[0.96]',
                    selected
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {selected ? (
                    <motion.span
                      layoutId="hero-vibe-state-pill"
                      transition={EASE_QUICK}
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--hairline)] shadow-sm"
                    />
                  ) : null}
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: stateDotColor(stateKey) }}
                    aria-hidden="true"
                  />
                  <span>{VIBE_SCENARIOS[stateKey].label}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <p className="text-xs text-[var(--text-tertiary)] flex items-center gap-1.5 select-none">
          <MousePointerClick className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>
            {hideStateSwitcher
              ? popoverOpen
                ? 'Click the dial or menu bar ring to test states'
                : 'Click the Vibe Ring in the menu bar to open the deck'
              : popoverOpen
                ? 'Click the menu bar ring to tuck the deck away'
                : 'Click the Vibe Ring in the menu bar to open the deck'}
          </span>
        </p>
      </div>

      {/* Edge-Lit Raycast Centerpiece Bezel */}
      <div className="raycast-stage-bezel">
        {/* Atmospheric macOS Wallpaper-Glass Stage */}
        <div
          className={[
            'relative rounded-[22px] overflow-hidden transition-all duration-500',
            isDark ? 'bg-[#070912]' : 'bg-[#EAF0F8]',
          ].join(' ')}
          style={{
            background: stageWallpaper,
          }}
        >
          {/* Aurora light curtains + subtle fluted glass refraction behind menu bar & deck */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              className="absolute -top-20 -left-16 w-[460px] h-[360px] rounded-full blur-3xl opacity-45 transition-colors duration-500"
              style={{
                background:
                  vibeState === 'vibing'
                    ? 'radial-gradient(circle, rgba(61,224,181,0.34), rgba(54,182,242,0.14) 58%, transparent 76%)'
                    : vibeState === 'mid'
                      ? 'radial-gradient(circle, rgba(255,197,66,0.36), rgba(245,158,11,0.14) 58%, transparent 76%)'
                      : 'radial-gradient(circle, rgba(255,94,108,0.38), rgba(225,29,72,0.14) 58%, transparent 76%)',
              }}
            />
            <div
              className="absolute -top-16 -right-12 w-[420px] h-[340px] rounded-full blur-3xl opacity-40 transition-colors duration-500"
              style={{
                background:
                  vibeState === 'vibing'
                    ? 'radial-gradient(circle, rgba(139,108,255,0.32), rgba(54,182,242,0.14) 60%, transparent 75%)'
                    : vibeState === 'mid'
                      ? 'radial-gradient(circle, rgba(255,197,66,0.32), rgba(245,158,11,0.12) 60%, transparent 75%)'
                      : 'radial-gradient(circle, rgba(255,94,108,0.34), rgba(225,29,72,0.12) 60%, transparent 75%)',
              }}
            />
            <span className="raycast-flutes absolute inset-0 opacity-65" />
            <div
              className={[
                'hidden lg:block absolute right-14 top-20 w-[340px] h-[340px] rounded-2xl border backdrop-blur-sm opacity-30',
                isDark ? 'border-white/[0.08] bg-white/[0.02]' : 'border-[#141833]/[0.08] bg-white/30',
              ].join(' ')}
            >
              <div className="flex items-center gap-1.5 px-3 py-2.5 border-b border-current/5">
                <span className="w-2 h-2 rounded-full bg-[#FF5F57]/70" />
                <span className="w-2 h-2 rounded-full bg-[#FEBC2E]/70" />
                <span className="w-2 h-2 rounded-full bg-[#28C840]/70" />
              </div>
            </div>
          </div>
        {/* Hyper-Realistic macOS Menu Bar Strip */}
        <div
          className={[
            'relative z-20 flex items-center justify-between h-9 px-3 sm:px-4 text-[12.5px] select-none border-b',
            isDark
              ? 'bg-[#0B0F1D]/72 border-white/[0.10] text-[#F5F7FF]'
              : 'bg-white/70 border-[#141833]/[0.08] text-[#111428]',
          ].join(' ')}
          style={{
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
          }}
        >
          {/* Left macOS Menu Items */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            {/* Apple silhouette glyph */}
            <svg
              width="12"
              height="14"
              viewBox="0 0 14 17"
              fill="currentColor"
              aria-hidden="true"
              className="shrink-0 opacity-90"
            >
              <path d="M11.6 9.03c-.02-1.88 1.53-2.79 1.6-2.83-.88-1.28-2.24-1.45-2.72-1.47-1.15-.12-2.26.68-2.85.68-.6 0-1.5-.66-2.48-.64-1.27.02-2.45.74-3.1 1.88-1.33 2.3-.34 5.7.95 7.56.63.91 1.38 1.93 2.37 1.89.95-.04 1.31-.61 2.46-.61 1.15 0 1.48.61 2.48.59 1.03-.02 1.68-.93 2.3-1.84.73-1.06 1.03-2.09 1.04-2.14-.02-.01-2.03-.78-2.05-3.07zM9.72 3.44c.52-.64.88-1.52.78-2.41-.76.03-1.68.51-2.22 1.14-.48.56-.91 1.46-.79 2.32.85.07 1.71-.42 2.23-1.05z" />
            </svg>

            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={scenario.activeApp}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 3 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="font-semibold tracking-[-0.01em] truncate"
              >
                {scenario.activeApp}
              </motion.span>
            </AnimatePresence>

            <div className="hidden md:flex items-center gap-3.5 opacity-75 font-normal">
              <span>File</span>
              <span>Edit</span>
              <span>View</span>
              <span>Window</span>
              <span>Help</span>
            </div>
          </div>

          {/* Right macOS Status Tray + Interactive VibeCheck Ring */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Optional Keep Awake static menu bar cup (authentic BRAND.md behavior) */}
            <AnimatePresence initial={false}>
              {keepAwake ? (
                <motion.span
                  key="menubar-awake"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={EASE_QUICK}
                  title="Keep Awake active"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--accent-primary)]/18 text-[var(--accent-primary)]"
                >
                  <Coffee className="w-3.5 h-3.5 stroke-[2]" aria-hidden="true" />
                </motion.span>
              ) : null}
            </AnimatePresence>

            {/* Optional Mic Muted indicator */}
            <AnimatePresence initial={false}>
              {micMuted ? (
                <motion.span
                  key="menubar-mic"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={EASE_QUICK}
                  title="Microphone muted"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[var(--accent-cooked)]/15 text-[var(--accent-cooked)]"
                >
                  <MicOff className="w-3.5 h-3.5 stroke-[2]" aria-hidden="true" />
                </motion.span>
              ) : null}
            </AnimatePresence>

            {/* Interactive VibeCheck Vibe Ring Menu Bar Item */}
            <div className="relative">
              <button
                ref={ringBtnRef}
                type="button"
                onClick={() => setPopoverOpen((prev) => !prev)}
                onMouseEnter={() => setRingHovered(true)}
                onMouseLeave={() => setRingHovered(false)}
                aria-expanded={popoverOpen}
                aria-controls={popoverId}
                aria-label={`VibeCheck menu bar ring — status ${scenario.label}. ${
                  popoverOpen ? 'Close' : 'Open'
                } VibeCheck Deck`}
                className={[
                  'relative inline-flex items-center gap-1.5 h-7 px-2 rounded-md cursor-pointer transition-colors active:scale-[0.96]',
                  popoverOpen
                    ? isDark
                      ? 'bg-white/[0.16]'
                      : 'bg-[#141833]/[0.10]'
                    : isDark
                      ? 'hover:bg-white/[0.11]'
                      : 'hover:bg-[#141833]/[0.07]',
                ].join(' ')}
              >
                <MenuBarVibeRing state={vibeState} recovering={isRecovering} isDark={isDark} />

                <AnimatePresence initial={false}>
                  {scenario.culpritBadge ? (
                    <motion.span
                      key={scenario.culpritBadge}
                      initial={{ opacity: 0, scale: 0.85, x: -4 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.85, x: -4 }}
                      transition={EASE_QUICK}
                      className="text-[11px] font-semibold tracking-[-0.01em] tabular-nums leading-none"
                      style={{
                        color:
                          vibeState === 'cooked' ? 'var(--accent-cooked)' : 'var(--accent-mid)',
                      }}
                    >
                      {scenario.culpritBadge}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </button>

              {/* Hover tooltip when popover is closed */}
              <AnimatePresence>
                {ringHovered && !popoverOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: 4, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={EASE_QUICK}
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-9 z-30 w-max max-w-[260px] px-3 py-1.5 rounded-xl text-[11.5px] font-medium text-[var(--text-primary)] liquid-glass liquid-glass--popover"
                  >
                    {scenario.verdict}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>

            {/* Wi-Fi */}
            <Wifi className="w-3.5 h-3.5 opacity-80 hidden sm:block shrink-0" aria-hidden="true" />

            {/* macOS Control Center dual sliders icon */}
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              className="opacity-80 hidden sm:block shrink-0"
            >
              <rect x="1.5" y="2.5" width="13" height="4.5" rx="2.25" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="11.5" cy="4.75" r="1.4" fill="currentColor" />
              <rect x="1.5" y="9" width="13" height="4.5" rx="2.25" stroke="currentColor" strokeWidth="1.3" />
              <circle cx="4.5" cy="11.25" r="1.4" fill="currentColor" />
            </svg>

            {/* Live macOS Clock */}
            <span className="font-medium tabular-nums tracking-[-0.01em] opacity-90 pl-0.5 text-[12px]">
              {clockLabel}
            </span>
          </div>
        </div>

        {/* Desktop Stage Canvas + Anchored Liquid Glass Deck Popover */}
        <div className="relative min-h-[520px] px-4 sm:px-7 pt-3.5 pb-7 flex flex-col lg:flex-row items-center lg:items-start justify-between gap-8">
          {leftSlot ? (
            <div className="w-full lg:flex-1 lg:max-w-[460px] lg:self-center lg:py-4 flex flex-col items-center">
              {leftSlot}
            </div>
          ) : (
            /* Quiet Desktop Ambient Context on Left (hidden on small screens when popover fills width) */
            <div className="hidden lg:flex flex-col justify-between self-stretch py-6 pl-4 max-w-[360px]">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11.5px] font-medium border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: stateDotColor(vibeState) }}
                    aria-hidden="true"
                  />
                  <span>
                    {vibeState === 'vibing'
                      ? 'Monochrome until needed'
                      : vibeState === 'mid'
                        ? 'Culprit badge surfaced automatically'
                        : 'Urgent badge · one-click recovery ready'}
                  </span>
                </div>

                <h3 className="mt-4 text-2xl font-medium headline-tight text-[var(--text-primary)] leading-tight text-balance">
                  {vibeState === 'vibing'
                    ? 'Calm on the surface. Precise one click deeper.'
                    : vibeState === 'mid'
                      ? 'Spot the runaway app before your fans scream.'
                      : 'Stop leaks and stuck dev servers in one click.'}
                </h3>

                <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)] text-pretty">
                  {vibeState === 'vibing'
                    ? 'VibeCheck stays a single monochrome ring while everything is healthy—zero noisy graphs crowding your menu bar.'
                    : vibeState === 'mid'
                      ? 'Helper processes fold cleanly under their parent app so you see who is actually burning CPU, not a wall of PIDs.'
                      : 'Click Stop Dev Server inside the deck to see the ring recover to Vibing with a checkmark sweep.'}
                </p>
              </div>

              {/* Subtle Desktop Widget Peek */}
              <GlassSurface variant="card" className="p-4 max-w-[290px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[var(--text-tertiary)]">
                    Menu bar state
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
                    {vibeState === 'vibing' ? '310° · Mono' : vibeState === 'mid' ? '208° · Amber' : '112° · Coral'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <VibeMark
                    state={vibeState}
                    size={34}
                    monochrome={vibeState === 'vibing'}
                    showCheck={vibeState === 'vibing'}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {scenario.label}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] truncate">
                      {scenario.culpritBadge ? `Badge: ${scenario.culpritBadge}` : 'No badge · Quiet mode'}
                    </div>
                  </div>
                </div>
              </GlassSurface>
            </div>
          )}

          {/* Spring-Loaded Liquid Glass VibeCheck Deck Popover */}
          <div className="relative w-full lg:w-[396px] sm:max-w-[396px] mx-auto lg:mx-0 lg:ml-auto lg:mr-4">
            <AnimatePresence mode="wait" initial={false}>
              {popoverOpen ? (
                <motion.div
                  ref={popoverRef}
                  id={popoverId}
                  key="vibecheck-popover"
                  role="region"
                  aria-label="VibeCheck Deck interactive preview"
                  initial={{ opacity: 0, y: -10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={EASE_ENTER}
                  style={{ transformOrigin: 'top right' }}
                  className="relative"
                >
                  <GlassSurface variant="popover" className="p-4 sm:p-[18px] text-left">
                    {/* 1. Plain-English Verdict Card */}
                    <div
                      className={[
                        'rounded-2xl p-3.5 border transition-colors',
                        isDark
                          ? 'bg-white/[0.045] border-white/[0.09]'
                          : 'bg-white/65 border-[#141833]/[0.08]',
                      ].join(' ')}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <VibeMark
                            state={vibeState}
                            size={30}
                            showCheck={vibeState === 'vibing'}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                                style={{
                                  color: stateDotColor(vibeState),
                                  backgroundColor:
                                    vibeState === 'vibing'
                                      ? 'rgba(61, 224, 181, 0.13)'
                                      : vibeState === 'mid'
                                        ? 'rgba(255, 197, 66, 0.16)'
                                        : 'rgba(255, 94, 108, 0.16)',
                                }}
                              >
                                {isRecovering ? (
                                  <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                                ) : null}
                                {scenario.label}
                              </span>
                              <span className="text-[11px] text-[var(--text-tertiary)] truncate">
                                Apple M3 Max
                              </span>
                            </div>
                          </div>
                        </div>

                        <kbd className="px-1.5 py-0.5 rounded-md text-[10.5px] font-medium text-[var(--text-tertiary)] border border-[var(--hairline)] bg-[var(--bg-subtle)] shrink-0">
                          ⌘K
                        </kbd>
                      </div>

                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={`${vibeState}-${recoveryNotice ?? 'base'}`}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.18, ease: 'easeOut' }}
                          className="mt-2.5"
                        >
                          <p className="text-[14px] font-semibold leading-snug text-[var(--text-primary)]">
                            {scenario.verdict}
                          </p>
                          <p className="mt-1 text-[12px] text-[var(--text-secondary)] tabular-nums">
                            {recoveryNotice ? (
                              <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)] font-medium">
                                <Check className="w-3.5 h-3.5 stroke-[2.5] shrink-0" aria-hidden="true" />
                                {recoveryNotice}
                              </span>
                            ) : (
                              scenario.verdictSub
                            )}
                          </p>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    {/* 2. Interactive Quick-Action Bar */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        aria-pressed={keepAwake}
                        onClick={() => setKeepAwake((prev) => !prev)}
                        className={[
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors active:scale-[0.96]',
                          keepAwake
                            ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                            : 'border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                        ].join(' ')}
                      >
                        <Coffee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{keepAwake ? 'Awake · 1h' : 'Keep Awake'}</span>
                      </button>

                      <button
                        type="button"
                        aria-pressed={micMuted}
                        onClick={() => setMicMuted((prev) => !prev)}
                        className={[
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors active:scale-[0.96]',
                          micMuted
                            ? 'border-[var(--accent-cooked)]/40 bg-[var(--accent-cooked)]/15 text-[var(--accent-cooked)]'
                            : 'border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                        ].join(' ')}
                      >
                        {micMuted ? (
                          <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{micMuted ? 'Mic Muted' : 'Mic Live'}</span>
                      </button>

                      <AnimatePresence mode="wait" initial={false}>
                        {scenario.fixAction ? (
                          <motion.button
                            key={scenario.fixAction.label}
                            type="button"
                            onClick={handleFixCulprit}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={EASE_QUICK}
                            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer active:scale-[0.96] transition-opacity hover:opacity-95"
                            style={{
                              backgroundColor:
                                vibeState === 'cooked'
                                  ? 'var(--accent-cooked)'
                                  : isDark
                                    ? '#FFC542'
                                    : '#A36500',
                              color:
                                vibeState === 'cooked' || !isDark ? '#FFFFFF' : '#141833',
                            }}
                          >
                            <Power className="w-3.5 h-3.5 stroke-[2.25] shrink-0" aria-hidden="true" />
                            <span>{scenario.fixAction.label}</span>
                          </motion.button>
                        ) : (
                          <motion.span
                            key="all-clear-pill"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="ml-auto inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--accent-primary)] px-2 py-1"
                          >
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Call Guard</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* 3. Live Interactive Module Tabs */}
                    <div
                      role="tablist"
                      aria-label="VibeCheck deck modules"
                      className="mt-3.5 grid grid-cols-4 gap-1 p-1 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-subtle)]"
                    >
                      {MODULE_TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveTab(tab.id)}
                            className={[
                              'relative flex items-center justify-center gap-1 py-1.5 px-1.5 rounded-xl text-[11.5px] font-medium cursor-pointer transition-colors active:scale-[0.96]',
                              active
                                ? 'text-[var(--text-primary)]'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                            ].join(' ')}
                          >
                            {active ? (
                              <motion.span
                                layoutId="deck-module-tab-pill"
                                transition={EASE_QUICK}
                                className={[
                                  'absolute inset-0 -z-10 rounded-xl border border-[var(--hairline)]',
                                  isDark ? 'bg-white/[0.10]' : 'bg-white/90 shadow-xs',
                                ].join(' ')}
                              />
                            ) : null}
                            <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* 4. Active Module Telemetry Panel */}
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`${vibeState}-${activeTab}`}
                        role="tabpanel"
                        aria-label={`${activeTab} telemetry`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="mt-3.5"
                      >
                        {/* Metric Header + Mini Sparkline Bars */}
                        <div className="flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2">
                              <span className="text-[28px] font-medium headline-tight tabular-nums leading-none text-[var(--text-primary)]">
                                {currentModule.headline}
                              </span>
                              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                                {currentModule.unit}
                              </span>
                            </div>
                            <p className="mt-1 text-[11.5px] text-[var(--text-tertiary)] truncate tabular-nums">
                              {currentModule.subtitle}
                            </p>
                          </div>

                          {/* 12-bar GPU-composited sparkline */}
                          <div
                            aria-hidden="true"
                            className="flex items-end gap-[3px] h-9 shrink-0"
                          >
                            {currentModule.bars.map((val, idx) => (
                              <motion.span
                                key={idx}
                                initial={{ scaleY: 0.25 }}
                                animate={{ scaleY: Math.max(0.14, val / 100) }}
                                transition={{
                                  ...EASE_ENTER,
                                  delay: idx * 0.015,
                                }}
                                style={{
                                  transformOrigin: 'bottom',
                                  backgroundColor:
                                    idx === currentModule.bars.length - 1
                                      ? toneColorVar(currentModule.accentTone)
                                      : isDark
                                        ? 'rgba(245, 247, 255, 0.20)'
                                        : 'rgba(17, 20, 40, 0.18)',
                                }}
                                className="w-[4px] h-full rounded-full"
                              />
                            ))}
                          </div>
                        </div>

                        {/* Folded Process Breakdown */}
                        <div className="mt-3.5 space-y-2.5">
                          {currentModule.rows.map((row) => (
                            <div
                              key={row.name}
                              className={[
                                'rounded-xl px-3 py-2 border',
                                isDark
                                  ? 'bg-white/[0.03] border-white/[0.06]'
                                  : 'bg-white/55 border-[#141833]/[0.07]',
                              ].join(' ')}
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-baseline gap-1.5 min-w-0">
                                  <span className="font-medium text-[var(--text-primary)] truncate">
                                    {row.name}
                                  </span>
                                  <span className="text-[11px] text-[var(--text-tertiary)] truncate">
                                    {row.meta}
                                  </span>
                                </div>
                                <span
                                  className="font-mono text-[11.5px] font-semibold tabular-nums shrink-0"
                                  style={{
                                    color:
                                      row.tone && row.tone !== 'normal'
                                        ? toneColorVar(row.tone)
                                        : 'var(--text-primary)',
                                  }}
                                >
                                  {row.value}
                                </span>
                              </div>

                              <div
                                aria-hidden="true"
                                className={[
                                  'mt-1.5 h-1.5 w-full rounded-full overflow-hidden',
                                  isDark ? 'bg-white/[0.08]' : 'bg-[#141833]/[0.08]',
                                ].join(' ')}
                              >
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: row.ratio }}
                                  transition={EASE_ENTER}
                                  style={{
                                    transformOrigin: 'left',
                                    backgroundColor: toneColorVar(row.tone),
                                  }}
                                  className="h-full w-full rounded-full"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    {/* 5. Calm Popover Footer */}
                    <div className="mt-3.5 pt-2.5 border-t border-[var(--hairline)] flex items-center justify-between text-[11px] text-[var(--text-tertiary)]">
                      <span>100% local · Never steals focus</span>
                      <span className="tabular-nums">Esc to close</span>
                    </div>
                  </GlassSurface>
                </motion.div>
              ) : (
                <motion.div
                  key="popover-closed-prompt"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={EASE_ENTER}
                  className="pt-20 pb-12 flex flex-col items-center text-center"
                >
                  <button
                    type="button"
                    onClick={() => setPopoverOpen(true)}
                    className="liquid-glass liquid-glass--pill liquid-glass-interactive inline-flex items-center gap-2.5 px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] cursor-pointer active:scale-[0.96]"
                  >
                    <VibeMark
                      state={vibeState}
                      size={20}
                      monochrome={vibeState === 'vibing'}
                      showCheck={vibeState === 'vibing'}
                    />
                    <span>Open VibeCheck Deck</span>
                  </button>
                  <p className="mt-2.5 text-xs text-[var(--text-tertiary)]">
                    Or click the Vibe Ring icon in the menu bar above
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

export default MacMenuBarDemo;
