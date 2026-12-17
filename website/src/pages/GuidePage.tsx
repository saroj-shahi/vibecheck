import { motion } from 'framer-motion';
import {
  BookOpen,
  ChevronDown,
  Command,
  RotateCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChapterCard } from '../components/guide/ChapterCard';
import { ShotLightbox } from '../components/guide/ShotLightbox';
import {
  GUIDE_CATEGORIES,
  GUIDE_CHAPTERS,
  KEYBOARD_SHORTCUTS,
  type GuideCategoryId,
  type GuideChapter,
  type GuideShot,
} from '../components/guide/types';
import { CopyPill } from '../components/ui/CopyPill';
import { GlassSurface } from '../components/ui/GlassSurface';
import { VibeMark } from '../components/ui/VibeMark';
import {
  APPLE_SPRING,
  HERO_CONTAINER_VARIANTS,
  HERO_ITEM_VARIANTS,
  SNAPPY_SPRING,
  VIEWPORT_ONCE,
} from '../lib/motion';
import type { SiteData } from '../types/site';

export interface GuidePageProps {
  siteData: SiteData;
}

const SUGGESTED_QUERIES = ['notch', 'claude', '--json', 'nepali', 'keep awake'];

function chapterMatchesQuery(chapter: GuideChapter, query: string): boolean {
  if (!query) return true;
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = [
    chapter.title,
    chapter.kicker,
    chapter.summary,
    chapter.settingsPath,
    chapter.shortcut ?? '',
    chapter.keywords,
    chapter.tip ?? '',
    ...chapter.steps.map(
      (s) => `${s.title} ${s.detail} ${s.code ?? ''} ${s.codeLabel ?? ''}`
    ),
    ...chapter.options.map((o) => `${o.name} ${o.path} ${o.detail}`),
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => haystack.includes(token));
}

export function GuidePage({ siteData }: GuidePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<GuideCategoryId>('all');
  const [activeSectionId, setActiveSectionId] = useState<string>(
    GUIDE_CHAPTERS[0]?.id ?? 'getting-started'
  );
  const [selectedShot, setSelectedShot] = useState<GuideShot | null>(null);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const categoryLabels = useMemo(
    () =>
      Object.fromEntries(
        GUIDE_CATEGORIES.map((c) => [c.id, c.label])
      ) as Record<GuideCategoryId, string>,
    []
  );

  const chapterNumbers = useMemo(
    () =>
      Object.fromEntries(
        GUIDE_CHAPTERS.map((ch, idx) => [
          ch.id,
          String(idx + 1).padStart(2, '0'),
        ])
      ) as Record<string, string>,
    []
  );

  const filteredChapters = useMemo(() => {
    return GUIDE_CHAPTERS.filter((ch) => {
      if (activeCategory !== 'all' && ch.cat !== activeCategory) {
        return false;
      }
      return chapterMatchesQuery(ch, searchQuery);
    });
  }, [activeCategory, searchQuery]);

  const filteredShortcuts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return KEYBOARD_SHORTCUTS;
    return KEYBOARD_SHORTCUTS.filter((sc) =>
      `${sc.keys} ${sc.where} ${sc.does}`.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const groupedToc = useMemo(() => {
    const visibleIds = new Set(filteredChapters.map((c) => c.id));
    return GUIDE_CATEGORIES.filter((cat) => cat.id !== 'all')
      .map((cat) => ({
        ...cat,
        chapters: GUIDE_CHAPTERS.filter(
          (ch) => ch.cat === cat.id && visibleIds.has(ch.id)
        ),
      }))
      .filter((group) => group.chapters.length > 0);
  }, [filteredChapters]);

  // Global `/` shortcut to focus search, `Escape` to clear & blur when focused
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (selectedShot) return;

      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (
        event.key === '/' &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditable
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedShot]);

  // Scroll-spy for sticky TOC
  useEffect(() => {
    const sectionIds = [
      ...filteredChapters.map((ch) => ch.id),
      'shortcuts',
    ];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) =>
              Math.abs(a.boundingClientRect.top) -
              Math.abs(b.boundingClientRect.top)
          );
        if (visible[0]?.target?.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: [0, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [filteredChapters]);

  const handleReset = useCallback(() => {
    setSearchQuery('');
    setActiveCategory('all');
    searchInputRef.current?.focus();
  }, []);

  const handleJumpToSection = useCallback((id: string) => {
    setActiveSectionId(id);
    setMobileTocOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const totalChapters = GUIDE_CHAPTERS.length;
  const hasFilters = searchQuery.trim().length > 0 || activeCategory !== 'all';

  return (
    <div className="px-4 sm:px-6 pt-12 sm:pt-16 pb-20 sm:pb-28">
      <div className="mx-auto max-w-6xl">
        {/* Hero Header */}
        <motion.section
          variants={HERO_CONTAINER_VARIANTS}
          initial="hidden"
          animate="visible"
          className="text-center max-w-3xl mx-auto"
        >
          <motion.div variants={HERO_ITEM_VARIANTS} className="flex justify-center">
            <GlassSurface
              variant="pill"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              <VibeMark state="vibing" size={14} />
              <span className="tabular-nums">
                Documentation · v{siteData.meta.version}
              </span>
              <span className="opacity-40" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums">
                macOS {siteData.meta.minMacOS}+
              </span>
            </GlassSurface>
          </motion.div>

          <motion.h1
            variants={HERO_ITEM_VARIANTS}
            className="mt-5 text-4xl sm:text-5xl md:text-[56px] font-bold headline-tight leading-[1.06] text-[var(--text-primary)]"
          >
            The VibeCheck <span className="brand-gradient-text">Guide</span>
          </motion.h1>

          <motion.p
            variants={HERO_ITEM_VARIANTS}
            className="mt-4 text-base sm:text-[17px] leading-relaxed text-[var(--text-secondary)] max-w-2xl mx-auto"
          >
            Walkthroughs, settings references, and CLI workflows for the Vibe
            Ring, Deck cockpit, system monitors, AI agents, Nepali BS calendar,
            and Keep Awake.
          </motion.p>

          {/* Quick CLI Pill */}
          <motion.div
            variants={HERO_ITEM_VARIANTS}
            className="mt-5 flex justify-center"
          >
            <CopyPill
              command="brew install --cask saroj-shahi/tap/vibecheck"
              label="Quick install"
              compact
            />
          </motion.div>

          {/* Floating Liquid Glass Search Bar */}
          <motion.div
            variants={HERO_ITEM_VARIANTS}
            className="mt-7 max-w-2xl mx-auto"
          >
            <GlassSurface
              variant="pill"
              className="flex items-center gap-3 px-4 py-2.5 sm:px-5 sm:py-3"
            >
              <Search
                className="w-4 h-4 text-[var(--text-tertiary)] shrink-0"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    if (searchQuery) {
                      setSearchQuery('');
                    } else {
                      searchInputRef.current?.blur();
                    }
                  }
                }}
                placeholder="Search features, Settings paths, shortcuts, or CLI flags…"
                aria-label="Search VibeCheck documentation"
                className="w-full bg-transparent text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />

              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="hidden sm:inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1.5 rounded-md text-[11px] font-mono text-[var(--text-tertiary)] bg-[var(--surface-code)] border border-[var(--hairline)] shrink-0"
                >
                  /
                </kbd>
              )}
            </GlassSurface>

            <div
              className="mt-2.5 flex items-center justify-between px-2 text-xs text-[var(--text-tertiary)]"
              aria-live="polite"
            >
              <span className="tabular-nums">
                Showing{' '}
                <strong className="font-semibold text-[var(--text-secondary)]">
                  {filteredChapters.length}
                </strong>{' '}
                of {totalChapters} chapters
              </span>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline cursor-pointer font-medium"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Reset filters
                </button>
              ) : (
                <span className="hidden sm:inline">
                  Press <kbd className="font-mono">/</kbd> to search ·{' '}
                  <kbd className="font-mono">Esc</kbd> to clear
                </span>
              )}
            </div>
          </motion.div>
        </motion.section>

        {/* Category Filter Bar with Shared-Layout Liquid Glass Pill */}
        <div className="mt-8 sm:mt-10 flex justify-center">
          <div className="max-w-full overflow-x-auto pb-1">
            <GlassSurface
              variant="pill"
              role="tablist"
              aria-label="Filter guide chapters by category"
              className="inline-flex items-center gap-1 p-1.5"
            >
              {GUIDE_CATEGORIES.map((cat) => {
                const isSelected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveCategory(cat.id)}
                    className={[
                      'relative px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer',
                      isSelected
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="guide-category-pill"
                        transition={SNAPPY_SPRING}
                        className="absolute inset-0 -z-10 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--hairline)] shadow-sm"
                      />
                    ) : null}
                    {cat.label}
                  </button>
                );
              })}
            </GlassSurface>
          </div>
        </div>

        {/* Mobile Collapsible TOC */}
        <div className="mt-6 lg:hidden">
          <GlassSurface variant="card" className="overflow-hidden">
            <button
              type="button"
              onClick={() => setMobileTocOpen((prev) => !prev)}
              aria-expanded={mobileTocOpen}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen
                  className="w-4 h-4 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  Jump to chapter ({filteredChapters.length} chapters + Shortcuts)
                </span>
              </span>
              <ChevronDown
                className={[
                  'w-4 h-4 text-[var(--text-tertiary)] transition-transform duration-200',
                  mobileTocOpen ? 'rotate-180' : '',
                ].join(' ')}
                aria-hidden="true"
              />
            </button>

            {mobileTocOpen ? (
              <nav
                aria-label="Mobile guide table of contents"
                className="px-3 pb-3 pt-1 border-t border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-2 gap-1"
              >
                {filteredChapters.map((ch) => (
                  <a
                    key={ch.id}
                    href={`#${ch.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleJumpToSection(ch.id);
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    <span className="font-mono text-[11px] text-[var(--accent-primary)] tabular-nums">
                      {chapterNumbers[ch.id]}
                    </span>
                    <span className="truncate">{ch.title}</span>
                  </a>
                ))}
                <a
                  href="#shortcuts"
                  onClick={(e) => {
                    e.preventDefault();
                    handleJumpToSection('shortcuts');
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <span className="font-mono text-[11px] text-[var(--accent-violet)]">
                    ⌘
                  </span>
                  <span>Keyboard Shortcuts</span>
                </a>
              </nav>
            ) : null}
          </GlassSurface>
        </div>

        {/* Two-Column Desktop Layout */}
        <div className="mt-8 lg:mt-10 lg:grid lg:grid-cols-[264px_minmax(0,1fr)] gap-8 items-start">
          {/* Sticky Liquid Glass TOC Sidebar */}
          <aside
            aria-label="Table of contents"
            className="hidden lg:block sticky top-24"
          >
            <GlassSurface
              variant="panel"
              className="p-4 max-h-[calc(100vh-7.5rem)] overflow-y-auto"
            >
              <div className="flex items-center justify-between px-2 pb-3 mb-3 border-b border-[var(--hairline)]">
                <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                  Chapters
                </span>
                <span className="text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
                  {filteredChapters.length}/{totalChapters}
                </span>
              </div>

              <nav className="space-y-4">
                {groupedToc.map((group) => (
                  <div key={group.id}>
                    <div className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--text-tertiary)]">
                      {group.label}
                    </div>
                    <ul className="space-y-0.5">
                      {group.chapters.map((ch) => {
                        const isActive = activeSectionId === ch.id;
                        return (
                          <li key={ch.id}>
                            <a
                              href={`#${ch.id}`}
                              onClick={(e) => {
                                e.preventDefault();
                                handleJumpToSection(ch.id);
                              }}
                              aria-current={isActive ? 'location' : undefined}
                              className={[
                                'group flex items-start justify-between gap-2 px-2.5 py-2 rounded-xl text-[12.5px] leading-snug transition-colors',
                                isActive
                                  ? 'bg-[var(--glass-bg-hover)] text-[var(--text-primary)] font-semibold border border-[var(--hairline)]'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] border border-transparent',
                              ].join(' ')}
                            >
                              <span className="flex items-start gap-2 min-w-0">
                                <span
                                  className={[
                                    'font-mono text-[11px] tabular-nums mt-0.5 shrink-0',
                                    isActive
                                      ? 'text-[var(--accent-primary)]'
                                      : 'text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)]',
                                  ].join(' ')}
                                >
                                  {chapterNumbers[ch.id]}
                                </span>
                                <span className="line-clamp-2">{ch.title}</span>
                              </span>

                              {ch.shortcut && ch.shortcut.length <= 8 ? (
                                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-code)] text-[var(--text-tertiary)] shrink-0 mt-0.5">
                                  {ch.shortcut}
                                </kbd>
                              ) : null}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}

                {/* Reference Group */}
                <div className="pt-2 border-t border-[var(--hairline)]">
                  <div className="px-2 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--text-tertiary)]">
                    Reference
                  </div>
                  <a
                    href="#shortcuts"
                    onClick={(e) => {
                      e.preventDefault();
                      handleJumpToSection('shortcuts');
                    }}
                    aria-current={
                      activeSectionId === 'shortcuts' ? 'location' : undefined
                    }
                    className={[
                      'flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-[12.5px] transition-colors',
                      activeSectionId === 'shortcuts'
                        ? 'bg-[var(--glass-bg-hover)] text-[var(--text-primary)] font-semibold border border-[var(--hairline)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] border border-transparent',
                    ].join(' ')}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[var(--accent-violet)]">
                        ⌘
                      </span>
                      <span>Keyboard Shortcuts</span>
                    </span>
                    <span className="text-[11px] font-mono text-[var(--text-tertiary)] tabular-nums">
                      {KEYBOARD_SHORTCUTS.length}
                    </span>
                  </a>
                </div>
              </nav>
            </GlassSurface>
          </aside>

          {/* Main Chapters Column */}
          <div className="min-w-0 space-y-6">
            {filteredChapters.length === 0 ? (
              <GlassSurface
                variant="card"
                className="p-8 sm:p-10 text-center"
              >
                <div className="mx-auto w-12 h-12 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-tertiary)]">
                  <Search className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-xl font-bold headline-tight text-[var(--text-primary)]">
                  No matching chapters found
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                  Nothing matched{' '}
                  <span className="font-mono text-[var(--text-primary)]">
                    &ldquo;{searchQuery}&rdquo;
                  </span>
                  {activeCategory !== 'all'
                    ? ` in ${categoryLabels[activeCategory]}`
                    : ''}
                  . Try another keyword or reset your filters.
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SUGGESTED_QUERIES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setActiveCategory('all');
                        setSearchQuery(term);
                      }}
                      className="px-3 py-1.5 rounded-full text-xs font-mono border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-colors cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="btn-primary-mint inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" aria-hidden="true" />
                    Reset search &amp; filters
                  </button>
                </div>
              </GlassSurface>
            ) : (
              filteredChapters.map((chapter) => (
                <ChapterCard
                  key={chapter.id}
                  chapter={chapter}
                  chapterNumber={chapterNumbers[chapter.id] ?? '00'}
                  categoryLabel={categoryLabels[chapter.cat]}
                  repo={siteData.meta.repo}
                  onSelectShot={setSelectedShot}
                />
              ))
            )}

            {/* Dedicated Keyboard Shortcuts Reference Matrix */}
            <motion.section
              id="shortcuts"
              aria-labelledby="shortcuts-heading"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={APPLE_SPRING}
              className="scroll-mt-24"
            >
              <GlassSurface variant="card" className="p-5 sm:p-7 md:p-8">
                <header className="pb-5 border-b border-[var(--hairline)] flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl border text-[var(--accent-violet)] bg-[var(--accent-violet)]/12 border-[var(--accent-violet)]/25">
                        <Command className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                        Reference
                      </span>
                    </div>
                    <h2
                      id="shortcuts-heading"
                      className="mt-3 text-2xl sm:text-[26px] font-bold headline-tight text-[var(--text-primary)]"
                    >
                      Keyboard Shortcuts Reference
                    </h2>
                    <p className="mt-1.5 text-[14.5px] text-[var(--text-secondary)]">
                      Global, Deck, and Settings keyboard bindings built into
                      VibeCheck.
                    </p>
                  </div>

                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[var(--bg-subtle)] border border-[var(--hairline)] text-[var(--text-secondary)]">
                    Settings › Shortcuts
                  </span>
                </header>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--hairline)] text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                        <th scope="col" className="py-2.5 pr-4">
                          Shortcut
                        </th>
                        <th scope="col" className="py-2.5 px-4">
                          Context
                        </th>
                        <th scope="col" className="py-2.5 pl-4">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline)]">
                      {(filteredShortcuts.length > 0
                        ? filteredShortcuts
                        : KEYBOARD_SHORTCUTS
                      ).map((sc) => (
                        <tr
                          key={sc.keys}
                          className="hover:bg-[var(--bg-subtle)] transition-colors"
                        >
                          <td className="py-3 pr-4 align-top whitespace-nowrap">
                            <kbd className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-medium bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-primary)]">
                              {sc.keys}
                            </kbd>
                          </td>
                          <td className="py-3 px-4 align-top whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11.5px] font-mono text-[var(--text-secondary)] bg-[var(--bg-subtle)] border border-[var(--hairline)]">
                              {sc.where}
                            </span>
                          </td>
                          <td className="py-3 pl-4 align-top text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                            {sc.does}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-6 rounded-2xl p-4 border border-[var(--hairline)] bg-[var(--bg-subtle)] flex items-start gap-3">
                  <ShieldAlert
                    className="w-4 h-4 text-[var(--accent-sky)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] m-0">
                    <strong className="font-semibold text-[var(--text-primary)]">
                      Secure Event Input:{' '}
                    </strong>
                    Whenever another macOS app holds Secure Event Input (such as
                    a password prompt), macOS pauses global hotkeys and the Deck
                    shows a status pill explaining why.
                  </p>
                </div>
              </GlassSurface>
            </motion.section>
          </div>
        </div>
      </div>

      {/* Click-to-zoom Screenshot Lightbox */}
      <ShotLightbox
        shot={selectedShot}
        onClose={() => setSelectedShot(null)}
      />
    </div>
  );
}

export default GuidePage;
