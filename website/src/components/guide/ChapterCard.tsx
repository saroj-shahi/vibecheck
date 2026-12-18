import {
  Check,
  ChevronRight,
  Lightbulb,
  Link2,
  Maximize2,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { CopyPill } from '../ui/CopyPill';
import { CodeBlock } from './CodeBlock';
import { InlineMarkdown } from './InlineMarkdown';
import type { GuideChapter, GuideShot } from './types';

export interface TocHeading {
  id: string;
  label: string;
  level: 2 | 3;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function stepAnchorId(chapterId: string, idx: number): string {
  return `${chapterId}-step-${idx + 1}`;
}

export function getChapterHeadings(chapter: GuideChapter): TocHeading[] {
  const headings: TocHeading[] = [];
  if (chapter.shots.length > 0) {
    headings.push({ id: 'screenshots', label: 'Screenshots', level: 2 });
  }
  headings.push({ id: 'walkthrough', label: 'Walkthrough', level: 2 });
  chapter.steps.forEach((step, idx) => {
    headings.push({
      id: stepAnchorId(chapter.id, idx),
      label: step.title.replace(/`/g, ''),
      level: 3,
    });
  });
  if (chapter.options.length > 0) {
    headings.push({ id: 'options', label: 'Options & Settings', level: 2 });
  }
  if (chapter.tip) {
    headings.push({ id: 'tip', label: 'Pro Tip', level: 2 });
  }
  return headings;
}

export interface ChapterCardProps {
  chapter: GuideChapter;
  chapterNumber: string;
  categoryLabel: string;
  repo: string;
  onSelectShot: (shot: GuideShot) => void;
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
    <article id={chapter.id} className="scroll-mt-28">
      {/* Top Breadcrumb + Copy Link Row */}
      <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-tertiary)]">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
          <span className="text-[var(--text-tertiary)] shrink-0">Manual</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="text-[var(--text-secondary)] truncate">{categoryLabel}</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="text-[var(--text-primary)] font-medium truncate">
            {chapter.title}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => void handleCopyAnchor()}
          aria-label={`Copy direct link to ${chapter.title}`}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-elevated)]/70 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--hairline-strong)] transition-colors cursor-pointer shrink-0"
        >
          {anchorCopied ? (
            <>
              <Check className="w-3 h-3 text-[var(--accent-primary)]" aria-hidden="true" />
              <span className="text-[var(--accent-primary)]">Copied</span>
            </>
          ) : (
            <>
              <Link2 className="w-3 h-3" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>
      </div>

      {/* Article Header */}
      <header className="mt-5 pb-7 border-b border-[var(--hairline)]">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)]">
          <span className="font-mono tabular-nums">{chapterNumber}</span>
          <span className="text-[var(--text-tertiary)]" aria-hidden="true">
            ·
          </span>
          <span className="text-[var(--text-tertiary)]">{chapter.kicker}</span>
        </div>

        <h1 className="mt-2.5 text-3xl sm:text-[36px] font-semibold headline-tight tracking-[-0.025em] leading-[1.12] text-[var(--text-primary)] text-balance">
          {chapter.title}
        </h1>

        <p className="mt-3.5 text-[16px] leading-[1.65] text-[var(--text-secondary)] text-pretty">
          <InlineMarkdown text={chapter.summary} repo={repo} />
        </p>

        {/* Compact Meta Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--hairline)] text-[var(--text-secondary)]">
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

        {chapter.id === 'getting-started' ? (
          <div className="mt-5">
            <CopyPill
              command="brew install --cask saroj-shahi/tap/vibecheck"
              label="Quick install"
              compact
              className="max-w-full"
            />
          </div>
        ) : null}
      </header>

      {/* Screenshots Section */}
      {chapter.shots.length > 0 ? (
        <section id="screenshots" aria-labelledby="screenshots-heading" className="mt-8 scroll-mt-28">
          <h2
            id="screenshots-heading"
            className="text-lg font-semibold headline-tight text-[var(--text-primary)] pb-2.5 border-b border-[var(--hairline)]"
          >
            Screenshots
          </h2>

          <div
            className={[
              'mt-4 grid gap-4',
              chapter.shots.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2',
            ].join(' ')}
          >
            {chapter.shots.map((shot) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => onSelectShot(shot)}
                aria-label={`Inspect full-size screenshot: ${shot.title}`}
                className="group relative text-left rounded-xl overflow-hidden border border-[var(--hairline)] bg-[var(--bg-elevated)]/70 hover:border-[var(--hairline-strong)] transition-colors cursor-pointer focus-visible:outline-2"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg-canvas)]/60 flex items-center justify-center p-3">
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
        </section>
      ) : null}

      {/* Walkthrough Timeline Section */}
      <section id="walkthrough" aria-labelledby="walkthrough-heading" className="mt-9 scroll-mt-28">
        <h2
          id="walkthrough-heading"
          className="text-lg font-semibold headline-tight text-[var(--text-primary)] pb-2.5 border-b border-[var(--hairline)]"
        >
          Walkthrough
        </h2>

        <ol className="mt-6 m-0 p-0 list-none space-y-6">
          {chapter.steps.map((step, idx) => {
            const isLast = idx === chapter.steps.length - 1;
            const anchorId = stepAnchorId(chapter.id, idx);
            return (
              <li key={step.title} className="relative pl-10">
                {/* Vertical rail connecting numbered steps */}
                {!isLast ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-[13px] top-8 -bottom-6 w-px bg-[var(--hairline)]"
                  />
                ) : null}

                {/* Circular step index */}
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0.5 inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-mono font-semibold tabular-nums border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--accent-primary)]"
                >
                  {idx + 1}
                </span>

                <div className="min-w-0">
                  <h3
                    id={anchorId}
                    className="scroll-mt-28 text-[16px] font-semibold text-[var(--text-primary)] leading-snug"
                  >
                    <InlineMarkdown text={step.title} repo={repo} />
                  </h3>

                  <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)]">
                    <InlineMarkdown text={step.detail} repo={repo} />
                  </p>

                  {step.code ? (
                    <CodeBlock
                      code={step.code}
                      label={step.codeLabel || 'Command'}
                      className="mt-3.5"
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Options & Settings Reference List */}
      {chapter.options.length > 0 ? (
        <section id="options" aria-labelledby="options-heading" className="mt-10 scroll-mt-28">
          <h2
            id="options-heading"
            className="text-lg font-semibold headline-tight text-[var(--text-primary)] pb-2.5 border-b border-[var(--hairline)]"
          >
            Options &amp; Settings
          </h2>

          <div className="mt-4 rounded-xl border border-[var(--hairline)] divide-y divide-[var(--hairline)] bg-[var(--bg-elevated)]/45 overflow-hidden">
            {chapter.options.map((opt) => (
              <div
                key={opt.name}
                id={`opt-${slugify(opt.name)}`}
                className="scroll-mt-28 px-4 py-3.5 sm:px-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[14px] font-semibold text-[var(--text-primary)]">
                    {opt.name}
                  </strong>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono text-[var(--text-tertiary)] bg-[var(--surface-code)] border border-[var(--hairline)] max-w-full truncate">
                    {opt.path}
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)] [overflow-wrap:anywhere]">
                  <InlineMarkdown text={opt.detail} repo={repo} />
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Raycast-Style Pro-Tip Callout */}
      {chapter.tip ? (
        <section id="tip" aria-label="Pro tip" className="mt-8 scroll-mt-28">
          <div className="rounded-xl border border-[var(--accent-primary)]/25 border-l-[3px] border-l-[var(--accent-primary)] bg-[var(--accent-primary)]/[0.06] px-4 py-3.5 flex items-start gap-3 min-w-0">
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
        </section>
      ) : null}
    </article>
  );
}

export default ChapterCard;
