import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Wifi } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { EASE_ENTER, EASE_QUICK } from '../../lib/motion';
import { useTweenedNumber } from '../../lib/useTweenedNumber';
import { VibeMark } from '../ui/VibeMark';

/** The readouts a typical stack of menu bar monitors adds. Values are illustrative. */
const READOUTS: Array<{ id: string; label: string; value: string; bars?: number[]; mobile?: boolean }> = [
  { id: 'cpu', label: 'CPU', value: '43%', bars: [3, 5, 4, 7, 6, 8], mobile: true },
  { id: 'gpu', label: 'GPU', value: '18%' },
  { id: 'mem', label: 'MEM', value: '71%', bars: [6, 6, 7, 7, 7, 7], mobile: true },
  { id: 'swap', label: 'SWAP', value: '1.2G' },
  { id: 'net', label: '↑ 1.2 ↓ 24', value: 'MB/s', mobile: true },
  { id: 'temp', label: 'CPU', value: '62°C' },
  { id: 'fan', label: 'FAN', value: '2140' },
  { id: 'disk', label: 'SSD', value: '82%' },
  { id: 'bat', label: 'BAT', value: '87%' },
  { id: 'watts', label: 'PWR', value: '14W' },
];

function MiniBars({ bars }: { bars: number[] }) {
  return (
    <span className="inline-flex items-end gap-px h-3" aria-hidden="true">
      {bars.map((h, i) => (
        <span key={i} className="w-[2px] rounded-[1px] bg-current opacity-70" style={{ height: `${h + 3}px` }} />
      ))}
    </span>
  );
}

export function MenuBarFoldSection() {
  const ref = useRef<HTMLElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const [folded, setFolded] = useState(false);

  // Fold once, shortly after the bar scrolls into view
  useEffect(() => {
    if (!inView) return;
    const t = window.setTimeout(() => setFolded(true), 700);
    return () => window.clearTimeout(t);
  }, [inView]);

  const count = Math.round(useTweenedNumber(folded ? 1 : READOUTS.length, 700));

  return (
    <section
      ref={ref}
      aria-labelledby="fold-heading"
      className="mx-auto max-w-6xl px-4 sm:px-6 pt-8 sm:pt-12"
    >
      <div className="max-w-2xl">
        <h2
          id="fold-heading"
          className="headline-tight text-3xl sm:text-4xl font-medium text-[var(--text-primary)] [text-wrap:balance]"
        >
          Ten readouts, or one ring
        </h2>
        <p className="mt-4 text-base leading-relaxed text-[var(--text-secondary)] [text-wrap:pretty]">
          Most monitors fill your menu bar with numbers you learn to ignore. VibeCheck folds them
          into one ring and only speaks up when something needs you.
        </p>
      </div>

      {/* The menu bar */}
      <div className="mt-10 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-elevated)] overflow-hidden">
        <div className="flex items-center justify-between gap-4 h-11 px-4 sm:px-5 text-[13px] text-[var(--text-primary)] border-b border-[var(--hairline)]">
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <span className="font-semibold">Xcode</span>
            <span className="text-[var(--text-secondary)]">File</span>
            <span className="text-[var(--text-secondary)]">Edit</span>
            <span className="text-[var(--text-secondary)]">View</span>
          </div>

          <motion.div layout className="flex items-center justify-end gap-3 sm:gap-4 min-w-0 flex-1">
            <AnimatePresence initial={false}>
              {!folded
                ? READOUTS.map((r, i) => (
                    <motion.span
                      key={r.id}
                      layout
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{
                        opacity: 0,
                        scale: 0.4,
                        x: 24,
                        transition: { ...EASE_ENTER, delay: (READOUTS.length - i) * 0.04 },
                      }}
                      transition={EASE_ENTER}
                      className={[
                        'items-center gap-1.5 font-mono text-[11px] tabular-nums whitespace-nowrap text-[var(--text-secondary)]',
                        r.mobile ? 'inline-flex' : 'hidden lg:inline-flex',
                      ].join(' ')}
                    >
                      {r.bars ? <MiniBars bars={r.bars} /> : null}
                      <span className="text-[var(--text-tertiary)]">{r.label}</span>
                      <span>{r.value}</span>
                    </motion.span>
                  ))
                : null}
            </AnimatePresence>

            <motion.span
              layout
              transition={EASE_ENTER}
              animate={{ scale: folded ? 1 : 0.9, opacity: folded ? 1 : 0.55 }}
              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-[var(--text-primary)]"
              style={{ background: folded ? 'var(--bg-raised)' : 'transparent' }}
            >
              <VibeMark monochrome size={16} />
            </motion.span>

            <Wifi className="hidden sm:block w-4 h-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
            <span className="hidden sm:inline whitespace-nowrap tabular-nums">Thu 9:41 AM</span>
          </motion.div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-4">
          <p className="m-0 text-sm text-[var(--text-secondary)]">
            <span className="font-mono tabular-nums text-[var(--text-primary)]">{count}</span>{' '}
            {count === 1 ? 'thing in your menu bar' : 'things in your menu bar'}
          </p>
          <button
            type="button"
            onClick={() => setFolded((f) => !f)}
            className="inline-flex items-center h-9 px-4 rounded-full text-sm font-medium text-[var(--text-primary)] bg-[var(--bg-raised)] border border-[var(--hairline)] hover:border-[var(--hairline-strong)] cursor-pointer transition-colors"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={folded ? 'unfold' : 'fold'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={EASE_QUICK}
              >
                {folded ? 'Show the clutter again' : 'Fold it into one ring'}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>
    </section>
  );
}

export default MenuBarFoldSection;
