import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { EASE_QUICK } from '../../lib/motion';
import { useTweenedNumber } from '../../lib/useTweenedNumber';
import { BigRing, RING_COLOR, type RingState } from '../ui/BigRing';

interface Scenario {
  label: string;
  title: string;
  cpu: number;
  cpuSpread: number;
  temp: number;
  tempSpread: number;
  mem: number;
  memSpread: number;
  hold: number;
}

/** Same stories the menu bar demo tells, so both always agree. */
const SCENARIOS: Record<RingState, Scenario> = {
  vibing: {
    label: 'Vibing',
    title: 'Vibing, all quiet',
    cpu: 11,
    cpuSpread: 5,
    temp: 46,
    tempSpread: 2,
    mem: 52,
    memSpread: 2,
    hold: 5000,
  },
  mid: {
    label: 'Mid',
    title: 'Mid, Xcode is compiling hard',
    cpu: 96,
    cpuSpread: 4,
    temp: 79,
    tempSpread: 3,
    mem: 74,
    memSpread: 2,
    hold: 4500,
  },
  cooked: {
    label: 'Cooked',
    title: 'Cooked, Vite and Docker eating RAM',
    cpu: 91,
    cpuSpread: 4,
    temp: 92,
    tempSpread: 2,
    mem: 94,
    memSpread: 2,
    hold: 4000,
  },
};

const STATE_CYCLE: Record<RingState, RingState> = {
  vibing: 'mid',
  mid: 'cooked',
  cooked: 'vibing',
};

const HALO_BG: Record<RingState, string> = {
  vibing:
    'radial-gradient(circle, rgba(61, 224, 181, 0.28) 0%, rgba(54, 182, 242, 0.14) 45%, transparent 72%)',
  mid: 'radial-gradient(circle, rgba(255, 197, 66, 0.28) 0%, rgba(245, 158, 11, 0.12) 48%, transparent 72%)',
  cooked: 'radial-gradient(circle, rgba(255, 94, 108, 0.30) 0%, rgba(225, 29, 72, 0.12) 48%, transparent 72%)',
};

/** Played once on load: calm, a build heats things up, memory runs out, then calm again. */
const STORY: RingState[] = ['vibing', 'mid', 'cooked', 'vibing'];

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export interface HeroRingProps {
  state: RingState;
  /** source is 'story' while the intro plays and 'user' once the visitor picks a state */
  onStateChange: (state: RingState, source: 'story' | 'user') => void;
  storyActive: boolean;
}

export function HeroRing({ state, onStateChange, storyActive }: HeroRingProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [drift, setDrift] = useState(0);
  const scenario = SCENARIOS[state];

  // Play the story once while visible and not hovered
  useEffect(() => {
    if (!storyActive || paused || !inView || reducedMotion()) return;
    if (step >= STORY.length - 1) return;
    const t = window.setTimeout(() => {
      const next = step + 1;
      setStep(next);
      onStateChange(STORY[next], 'story');
    }, SCENARIOS[STORY[step]].hold);
    return () => window.clearTimeout(t);
  }, [step, storyActive, paused, inView, onStateChange]);

  // Small live drift so the reading feels like a real Mac
  useEffect(() => {
    if (!inView || reducedMotion()) return;
    const t = window.setInterval(() => setDrift(Math.random() - 0.5), 1600);
    return () => window.clearInterval(t);
  }, [inView]);

  const cpuTarget = Math.min(99, Math.max(1, Math.round(scenario.cpu + drift * scenario.cpuSpread)));
  const tempTarget = Math.min(99, Math.max(32, Math.round(scenario.temp + drift * scenario.tempSpread)));
  const memTarget = Math.min(99, Math.max(10, Math.round(scenario.mem + drift * scenario.memSpread)));

  const cpuVal = Math.round(useTweenedNumber(cpuTarget, 700));
  const tempVal = Math.round(useTweenedNumber(tempTarget, 700));
  const memVal = Math.round(useTweenedNumber(memTarget, 700));

  const telemetry = [
    { label: 'CPU', value: `${cpuVal}%`, ratio: cpuVal / 100, elevated: cpuVal >= 70 },
    { label: 'Temp', value: `${tempVal}°C`, ratio: Math.min(1, tempVal / 100), elevated: tempVal >= 75 },
    { label: 'Memory', value: `${memVal}%`, ratio: memVal / 100, elevated: memVal >= 72 },
  ];

  const handleCycleDial = () => {
    onStateChange(STATE_CYCLE[state], 'user');
  };

  return (
    <div
      ref={ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="w-full max-w-[380px] mx-auto"
    >
      <figure className="m-0 flex flex-col items-center text-center">
        {/* Compact translucent status pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11.5px] border border-[#141833]/[0.10] dark:border-white/[0.12] bg-white/65 dark:bg-white/[0.06] backdrop-blur-md">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            {!reducedMotion() ? (
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-55"
                style={{ backgroundColor: RING_COLOR[state] }}
              />
            ) : null}
            <span
              className="relative inline-flex rounded-full h-2 w-2 transition-colors duration-300"
              style={{ backgroundColor: RING_COLOR[state] }}
            />
          </span>
          <span className="font-medium text-[var(--text-primary)]">Live verdict</span>
          <span className="text-[var(--text-tertiary)]" aria-hidden="true">
            ·
          </span>
          <span className="text-[var(--text-secondary)]">Apple M3 Max</span>
          <span className="hidden sm:inline text-[var(--text-tertiary)]" aria-hidden="true">
            ·
          </span>
          <span className="hidden sm:inline text-[10.5px] text-[var(--text-tertiary)]">
            {storyActive ? 'Auto' : 'Click dial'}
          </span>
        </div>

        {/* Clickable Mood Dial floating over ambient halo */}
        <div className="relative mt-3 flex items-center justify-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-all duration-500"
            style={{ background: HALO_BG[state] }}
          />
          <button
            type="button"
            onClick={handleCycleDial}
            aria-label={`Mood Dial currently ${scenario.label}. Click to cycle to ${SCENARIOS[STATE_CYCLE[state]].label}.`}
            title="Click dial to test states"
            className="relative rounded-full p-1 cursor-pointer transition-transform duration-150 active:scale-[0.985] focus-visible:outline-2"
          >
            <BigRing state={state} size={220} className="sm:w-[248px] sm:h-[248px]" />
          </button>
        </div>

        {/* Animated verdict title */}
        <figcaption className="mt-2 w-full" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={scenario.title}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={EASE_QUICK}
              className="m-0 text-[17px] sm:text-lg font-medium headline-tight text-[var(--text-primary)]"
            >
              {scenario.title}
            </motion.p>
          </AnimatePresence>
        </figcaption>

        {/* Compact 3-column translucent glass micro-telemetry strip */}
        <dl className="m-0 mt-3.5 w-full grid grid-cols-3 gap-2 text-left">
          {telemetry.map((item) => (
            <div
              key={item.label}
              className="relative overflow-hidden rounded-xl border border-[#141833]/[0.08] dark:border-white/[0.09] bg-white/65 dark:bg-white/[0.045] backdrop-blur-md px-3 py-2"
            >
              <dt className="text-[10.5px] font-medium text-[var(--text-tertiary)]">{item.label}</dt>
              <dd className="m-0 mt-0.5 text-[15px] font-semibold headline-tight tabular-nums text-[var(--text-primary)]">
                {item.value}
              </dd>
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] transition-all duration-500"
                style={{
                  width: `${Math.round(item.ratio * 100)}%`,
                  backgroundColor: item.elevated ? RING_COLOR[state] : 'var(--accent-primary)',
                  opacity: item.elevated ? 0.9 : 0.45,
                }}
              />
            </div>
          ))}
        </dl>

        {/* Sliding segmented pill switcher */}
        <div
          role="radiogroup"
          aria-label="Ring state"
          className="mt-3.5 inline-flex items-center gap-1 p-1 rounded-full border border-[#141833]/[0.10] dark:border-white/[0.11] bg-white/70 dark:bg-black/35 backdrop-blur-md"
        >
          {(Object.keys(SCENARIOS) as RingState[]).map((s) => {
            const on = state === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onStateChange(s, 'user')}
                className={[
                  'relative inline-flex items-center gap-2 h-8 px-3.5 rounded-full text-[12.5px] font-medium cursor-pointer transition-colors',
                  on
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {on ? (
                  <motion.span
                    layoutId="hero-ring-state-pill"
                    transition={EASE_QUICK}
                    className="absolute inset-0 rounded-full bg-white dark:bg-white/[0.14] border border-[#141833]/[0.08] dark:border-white/[0.12] shadow-xs"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className="relative z-10 w-1.5 h-1.5 rounded-full"
                  style={{ background: RING_COLOR[s] }}
                />
                <span className="relative z-10">{SCENARIOS[s].label}</span>
              </button>
            );
          })}
        </div>
      </figure>
    </div>
  );
}

export default HeroRing;
