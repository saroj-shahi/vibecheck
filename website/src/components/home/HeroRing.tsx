import { AnimatePresence, motion, useInView } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { EASE_QUICK } from '../../lib/motion';
import { useTweenedNumber } from '../../lib/useTweenedNumber';
import { BigRing, RING_COLOR, type RingState } from '../ui/BigRing';
import { GlassSurface } from '../ui/GlassSurface';

interface Scenario {
  label: string;
  title: string;
  /** Base value of the live figure and how the caption reads it */
  base: number;
  spread: number;
  caption: (value: number) => string;
  hold: number;
}

/** Same stories the menu bar demo below tells, so both always agree. */
const SCENARIOS: Record<RingState, Scenario> = {
  vibing: {
    label: 'Vibing',
    title: 'Vibing, all quiet',
    base: 11,
    spread: 6,
    caption: (v) => `${v}% CPU, 46 °C, fans silent`,
    hold: 5000,
  },
  mid: {
    label: 'Mid',
    title: 'Mid, Xcode is compiling hard',
    base: 96,
    spread: 4,
    caption: (v) => `${v}% CPU, 79 °C, fans at 2,400 RPM`,
    hold: 4500,
  },
  cooked: {
    label: 'Cooked',
    title: 'Cooked, Vite and Docker are eating memory',
    base: 94,
    spread: 2,
    caption: (v) => `${v}% memory, 6.4 GB swap, 92 °C`,
    hold: 4000,
  },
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

  const target = Math.min(99, Math.max(1, Math.round(scenario.base + drift * scenario.spread)));
  const value = Math.round(useTweenedNumber(target, 700));

  return (
    <div
      ref={ref}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <GlassSurface variant="panel" className="p-6 sm:p-8">
        <figure className="m-0 flex flex-col items-center text-center">
          <BigRing state={state} size={220} className="sm:w-[260px] sm:h-[260px]" />

          <figcaption className="mt-6 w-full" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={scenario.title}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={EASE_QUICK}
                className="m-0 text-lg font-medium headline-tight text-[var(--text-primary)]"
              >
                {scenario.title}
              </motion.p>
            </AnimatePresence>
            <p className="m-0 mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
              {scenario.caption(value)}
            </p>
          </figcaption>

          <div
            role="radiogroup"
            aria-label="Ring state"
            className="mt-6 inline-flex items-center gap-1 p-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-canvas)]"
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
                    'inline-flex items-center gap-2 h-8 px-3 rounded-full text-[13px] font-medium cursor-pointer transition-colors',
                    on
                      ? 'bg-[var(--bg-raised)] text-[var(--text-primary)]'
                      : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: RING_COLOR[s] }}
                  />
                  {SCENARIOS[s].label}
                </button>
              );
            })}
          </div>
        </figure>
      </GlassSurface>
    </div>
  );
}

export default HeroRing;
