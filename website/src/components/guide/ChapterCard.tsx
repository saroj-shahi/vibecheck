import { motion } from 'framer-motion';
import {
  Check,
  Lightbulb,
  Link2,
  Maximize2,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { APPLE_SPRING, VIEWPORT_ONCE } from '../../lib/motion';
import { GlassSurface } from '../ui/GlassSurface';
import { CodeBlock } from './CodeBlock';
import { InlineMarkdown } from './InlineMarkdown';
import type { GuideBadgeTone, GuideChapter, GuideShot } from './types';

export interface ChapterCardProps {
  chapter: GuideChapter;
  chapterNumber: string;
  categoryLabel: string;
  repo: string;
  onSelectShot: (shot: GuideShot) => void;
}

const BADGE_TONE_CLASSES: Record<GuideBadgeTone, string> = {
  mint: 'text-[var(--accent-primary)] bg-[var(--accent-primary)]/12 border-[var(--accent-primary)]/25',
  sky: 'text-[var(--accent-sky)] bg-[var(--accent-sky)]/12 border-[var(--accent-sky)]/25',
  violet:
    'text-[var(--accent-violet)] bg-[var(--accent-violet)]/12 border-[var(--accent-violet)]/25',
  red: 'text-[var(--accent-cooked)] bg-[var(--accent-cooked)]/12 border-[var(--accent-cooked)]/25',
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function ChapterCard({
  chapter,
  chapterNumber,
  categoryLabel,
  repo,
  onSelectShot,
}: ChapterCardProps) {
  const [anchorCopied, setAnchorCopied] = useState(false);

  const handleCopyAnchor = useCallback(async () => {
    const url = `${window.location.origin}/guide#${chapter.id}`;
    try {
      await navigator.clipboard.writeText(url);
      window.history.replaceState(null, '', `/guide#${chapter.id}`);
      setAnchorCopied(true);
      window.setTimeout(() => setAnchorCopied(false), 1800);
    } catch {
      window.location.hash = chapter.id;
    }
  }, [chapter.id]);

  return (
    <motion.article
      id={chapter.id}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={APPLE_SPRING}
      className="scroll-mt-24"
    >
      <GlassSurface variant="card" className="p-5 sm:p-7 md:p-8">
        {/* Chapter Header */}
        <header className="pb-6 border-b border-[var(--hairline)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={[
                  'inline-flex items-center justify-center min-w-[2.25rem] h-8 px-2 rounded-xl border text-xs font-mono font-semibold tabular-nums shrink-0',
                  BADGE_TONE_CLASSES[chapter.badgeTone],
                ].join(' ')}
              >
                {chapter.badge}
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)] truncate">
                {chapter.kicker}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-mono text-[var(--text-tertiary)] tabular-nums">
                #{chapterNumber}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyAnchor()}
                aria-label={`Copy direct link to ${chapter.title}`}
                title="Copy direct link"
                className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-colors cursor-pointer"
              >
                {anchorCopied ? (
                  <Check
                    className="w-3.5 h-3.5 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <h2 className="mt-3.5 text-2xl sm:text-[26px] font-bold headline-tight text-[var(--text-primary)] leading-tight">
            {chapter.title}
          </h2>

          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            <InlineMarkdown text={chapter.summary} repo={repo} />
          </p>

          {/* Meta pills: Category, macOS Settings path, Keyboard shortcut */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--hairline)] text-[var(--text-secondary)]">
              {categoryLabel}
            </span>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--hairline)] text-[var(--text-secondary)]">
              <SlidersHorizontal
                className="w-3 h-3 text-[var(--accent-primary)] shrink-0"
                aria-hidden="true"
              />
              <span>{chapter.settingsPath}</span>
            </span>

            {chapter.shortcut ? (
              <kbd className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-primary)]">
                {chapter.shortcut}
              </kbd>
            ) : null}
          </div>
        </header>

        {/* Authentic Screenshots */}
        {chapter.shots.length > 0 ? (
          <div
            className={[
              'mt-6 grid gap-4',
              chapter.shots.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2',
            ].join(' ')}
          >
            {chapter.shots.map((shot) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => onSelectShot(shot)}
                aria-label={`Inspect full-size screenshot: ${shot.title}`}
                className="group relative text-left rounded-2xl overflow-hidden border border-[var(--hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--glass-bg-hover)] transition-all duration-200 cursor-pointer focus-visible:outline-2"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-elevated)]/70 flex items-center justify-center p-3">
                  <img
                    src={shot.src}
                    alt={shot.alt}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--hairline)] bg-[var(--glass-bg-popover)] text-[var(--text-secondary)] opacity-80 group-hover:opacity-100 group-hover:text-[var(--text-primary)] transition-opacity">
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-t border-[var(--hairline)]">
                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {shot.title}
                  </span>
                  <span className="text-[11px] text-[var(--text-tertiary)] truncate">
                    {shot.tag}
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : null}

        {/* Numbered Interactive Walkthrough Steps */}
        <div className="mt-7">
          <h3 className="text-xs font-semibold uppercase tracking-[0.09em] text-[var(--text-tertiary)] mb-4">
            Step-by-step walkthrough
          </h3>

          <ol className="space-y-4">
            {chapter.steps.map((step, idx) => (
              <li
                key={step.title}
                className="flex gap-3.5 sm:gap-4 rounded-2xl p-4 border border-[var(--hairline)] bg-[var(--bg-subtle)]"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono font-semibold tabular-nums shrink-0 mt-0.5 border border-[var(--hairline)] bg-[var(--glass-bg-pill)] text-[var(--accent-primary)]"
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>

                <div className="min-w-0 flex-1">
                  <h4 className="text-[15px] font-semibold text-[var(--text-primary)] leading-snug">
                    <InlineMarkdown text={step.title} repo={repo} />
                  </h4>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                    <InlineMarkdown text={step.detail} repo={repo} />
                  </p>

                  {step.code ? (
                    <CodeBlock
                      code={step.code}
                      label={step.codeLabel || 'Command'}
                      className="mt-3"
                    />
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Options & Settings Grid */}
        {chapter.options.length > 0 ? (
          <div className="mt-7">
            <h3 className="text-xs font-semibold uppercase tracking-[0.09em] text-[var(--text-tertiary)] mb-3.5">
              Options &amp; Settings
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {chapter.options.map((opt) => (
                <div
                  key={opt.name}
                  id={`opt-${slugify(opt.name)}`}
                  className="min-w-0 rounded-2xl p-4 border border-[var(--hairline)] bg-[var(--bg-subtle)] flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                    <strong className="text-[14px] font-semibold text-[var(--text-primary)]">
                      {opt.name}
                    </strong>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono text-[var(--text-tertiary)] bg-[var(--surface-code)] border border-[var(--hairline)] max-w-full truncate">
                      {opt.path}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] [overflow-wrap:anywhere]">
                    <InlineMarkdown text={opt.detail} repo={repo} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Pro-Tip Callout */}
        {chapter.tip ? (
          <div className="mt-6 rounded-2xl p-4 border border-[var(--accent-primary)]/25 bg-[var(--accent-primary)]/[0.07] flex items-start gap-3 min-w-0">
            <Lightbulb
              className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="min-w-0 flex-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)] m-0 [overflow-wrap:anywhere]">
              <strong className="font-semibold text-[var(--text-primary)]">
                Tip:{' '}
              </strong>
              <InlineMarkdown text={chapter.tip} repo={repo} />
            </p>
          </div>
        ) : null}
      </GlassSurface>
    </motion.article>
  );
}

export default ChapterCard;
