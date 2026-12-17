import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EASE_ENTER, EASE_QUICK, VIEWPORT_ONCE } from '../../lib/motion';
import { useTweenedNumber } from '../../lib/useTweenedNumber';
import { BigRing, RING_COLOR, type RingState } from '../ui/BigRing';
import { GlassSurface } from '../ui/GlassSurface';

interface Workload {
  id: string;
  /** The app name VibeCheck would blame */
  app: string;
  label: string;
  detail: string;
  cpu: number;
  mem: number;
  heat: number;
}

const WORKLOADS: Workload[] = [
  { id: 'chrome', app: 'Chrome', label: 'Chrome with 40 tabs', detail: 'Three of them are playing video', cpu: 14, mem: 20, heat: 5 },
  { id: 'agents', app: 'Claude Code', label: 'Three Claude Code agents', detail: 'Refactoring in parallel', cpu: 16, mem: 12, heat: 6 },
  { id: 'docker', app: 'Docker', label: 'Docker with six containers', detail: 'Postgres, Redis and friends', cpu: 12, mem: 24, heat: 5 },
  { id: 'xcode', app: 'Xcode', label: 'A clean Xcode build', detail: 'All cores, no mercy', cpu: 52, mem: 12, heat: 22 },
  { id: 'export', app: 'Final Cut Pro', label: 'A 4K export in Final Cut Pro', detail: 'Twelve minutes of footage', cpu: 34, mem: 10, heat: 24 },
];

const BASE = { cpu: 6, mem: 34, temp: 44 };

function evaluate(active: Set<string>) {
  const running = WORKLOADS.filter((w) => active.has(w.id));
  const cpu = Math.min(99, BASE.cpu + running.reduce((sum, w) => sum + w.cpu, 0));
  const mem = Math.min(97, BASE.mem + running.reduce((sum, w) => sum + w.mem, 0));
  const temp = Math.min(99, BASE.temp + running.reduce((sum, w) => sum + w.heat, 0));

  const hot = cpu >= 85 || temp >= 86;
  const tight = mem >= 90;
  const state: RingState =
    hot || tight ? 'cooked' : cpu >= 55 || mem >= 75 || temp >= 72 ? 'mid' : 'vibing';

  // Blame memory only when memory is the problem and heat isn't
  const reason: 'heat' | 'memory' =
    (tight && !hot) || (state === 'mid' && mem >= 75 && cpu < 55 && temp < 72) ? 'memory' : 'heat';
  const score = (w: Workload) => (reason === 'memory' ? w.mem : w.cpu + w.heat);
  const culprit = running.length
    ? running.reduce((top, w) => (score(w) > score(top) ? w : top))
    : null;

  return { cpu, mem, temp, state, culprit, reason };
}

function verdictFor(
  state: RingState,
  culprit: Workload | null,
  reason: 'heat' | 'memory',
  cpu: number,
  mem: number,
  temp: number,
) {
  if (!culprit) {
    return { title: 'Vibing, all quiet', line: 'Nothing is working hard. Fans silent.' };
  }
  if (state === 'vibing') {
    return {
      title: 'Vibing, plenty of headroom',
      line: `${culprit.app} is the busiest app, and that's fine.`,
    };
  }
  if (reason === 'memory') {
    return state === 'mid'
      ? {
          title: `Mid, ${culprit.app} is eating memory`,
          line: `Memory is at ${mem}%. Close something you're not using.`,
        }
      : {
          title: `Cooked, ${culprit.app} is out of room`,
          line: `Memory is at ${mem}% and macOS is swapping to disk.`,
        };
  }
  if (state === 'mid') {
    return {
      title: `Mid, ${culprit.app} is warming things up`,
      line: `${cpu}% CPU and ${temp} °C. Worth a look if it lasts.`,
    };
  }
  return {
    title: `Cooked, ${culprit.app} is throttling your Mac`,
    line: `${temp} °C and ${cpu}% CPU. The fans can't keep up.`,
  };
}

const STATE_LABEL: Record<RingState, string> = { vibing: 'Vibing', mid: 'Mid', cooked: 'Cooked' };

function Figure({ label, value, unit }: { label: string; value: number; unit: string }) {
  const shown = Math.round(useTweenedNumber(value));
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[var(--text-tertiary)]">{label}</dt>
      <dd className="m-0 mt-1 text-2xl sm:text-[28px] font-medium headline-tight tabular-nums text-[var(--text-primary)]">
        {shown}
        <span className="ml-0.5 text-base text-[var(--text-tertiary)]">{unit}</span>
      </dd>
    </div>
  );
}

export function StressTestSection() {
  const [active, setActive] = useState<Set<string>>(() => new Set());
  const { cpu, mem, temp, state, culprit, reason } = useMemo(() => evaluate(active), [active]);
  const verdict = verdictFor(state, culprit, reason, cpu, mem, temp);

  const toggle = (id: string) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section
      aria-labelledby="stress-heading"
      className="mx-auto max-w-6xl px-4 sm:px-6 pt-20 sm:pt-28"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={EASE_ENTER}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
      >
        {/* Left: the pitch and the workloads */}
        <div className="lg:col-span-5">
          <h2
            id="stress-heading"
            className="headline-tight text-3xl sm:text-4xl font-medium text-[var(--text-primary)] [text-wrap:balance]"
          >
            Go on, try to cook it
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
            Pile on the work a real day throws at your Mac. The ring shrinks and changes colour as
            things heat up, and VibeCheck tells you which app to blame.
          </p>

          <ul className="mt-8 space-y-2" aria-label="Workloads">
            {WORKLOADS.map((w) => {
              const on = active.has(w.id);
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    onClick={() => toggle(w.id)}
                    className={[
                      'w-full flex items-center justify-between gap-4 px-4 h-14 rounded-xl border text-left cursor-pointer transition-colors',
                      on
                        ? 'bg-[var(--bg-raised)] border-[var(--hairline-strong)]'
                        : 'bg-transparent border-[var(--hairline)] hover:bg-[var(--bg-subtle)]',
                    ].join(' ')}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-[var(--text-primary)] truncate">
                        {w.label}
                      </span>
                      <span className="block text-xs text-[var(--text-tertiary)] truncate">{w.detail}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={[
                        'relative inline-flex shrink-0 w-9 h-5 rounded-full transition-colors',
                        on ? 'bg-[var(--accent-primary)]' : 'bg-[var(--hairline-strong)]',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform',
                          on ? 'translate-x-4' : 'translate-x-0',
                        ].join(' ')}
                      />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right: the ring, the verdict and the numbers */}
        <GlassSurface variant="panel" className="lg:col-span-7 p-6 sm:p-10 overflow-hidden">
          <div className="flex flex-col items-center text-center">
            <div className="relative">
              <BigRing state={state} size={240} className="sm:w-[280px] sm:h-[280px]" />
            </div>

            <span
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium transition-colors"
              style={{ color: RING_COLOR[state] }}
            >
              {STATE_LABEL[state]}
            </span>

            <div className="mt-2 min-h-[76px] max-w-md" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={verdict.title}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={EASE_QUICK}
                >
                  <p className="m-0 text-xl sm:text-2xl font-medium headline-tight text-[var(--text-primary)] [text-wrap:balance]">
                    {verdict.title}
                  </p>
                  <p className="m-0 mt-1.5 text-sm text-[var(--text-secondary)]">{verdict.line}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-4 h-10 flex items-center justify-center gap-2">
              <AnimatePresence initial={false} mode="popLayout">
                {culprit && state !== 'vibing' ? (
                  <motion.button
                    key={`quit-${culprit.id}`}
                    type="button"
                    onClick={() => toggle(culprit.id)}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={EASE_QUICK}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-raised)] border border-[var(--hairline-strong)] hover:border-[var(--text-tertiary)] cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    Quit {culprit.app}
                  </motion.button>
                ) : null}
                {active.size > 0 ? (
                  <motion.button
                    key="reset"
                    type="button"
                    onClick={() => setActive(new Set())}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={EASE_QUICK}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Reset
                  </motion.button>
                ) : null}
              </AnimatePresence>
            </div>

            <dl className="mt-8 pt-6 w-full grid grid-cols-3 gap-4 border-t border-[var(--hairline)] text-left">
              <Figure label="CPU" value={cpu} unit="%" />
              <Figure label="Memory" value={mem} unit="%" />
              <Figure label="Temperature" value={temp} unit="°C" />
            </dl>

            <p className="m-0 mt-6 text-xs text-[var(--text-tertiary)]">
              A simulation of how the ring reacts. On your Mac it reads the real sensors.
            </p>
          </div>
        </GlassSurface>
      </motion.div>
    </section>
  );
}

export default StressTestSection;
