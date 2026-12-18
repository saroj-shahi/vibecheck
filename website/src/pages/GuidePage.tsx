import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Bot,
  Calendar,
  ChevronDown,
  CircleDot,
  Coffee,
  Command,
  Cpu,
  HardDrive,
  Keyboard,
  LayoutGrid,
  ListTree,
  Menu,
  Rocket,
  Search,
  Terminal,
  Thermometer,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChapterCard,
  getChapterHeadings,
  slugify,
  type TocHeading,
} from '../components/guide/ChapterCard';
import { DocsSearchModal } from '../components/guide/DocsSearchModal';
import { SHORTCUTS_HEADINGS, ShortcutsArticle } from '../components/guide/ShortcutsArticle';
import { ShotLightbox } from '../components/guide/ShotLightbox';
import {
  GUIDE_CATEGORIES,
  GUIDE_CHAPTERS,
  type GuideChapter,
  type GuideShot,
} from '../components/guide/types';
import { EASE_QUICK } from '../lib/motion';
import type { SiteData } from '../types/site';

export interface GuidePageProps {
  siteData: SiteData;
}

interface ManualNavPage {
  id: string;
  title: string;
  cat: string;
  icon: LucideIcon;
  chapter?: GuideChapter;
}

const PAGE_ICONS: Record<string, LucideIcon> = {
  'getting-started': Rocket,
  'vibe-ring': CircleDot,
  deck: LayoutGrid,
  'command-palette': Command,
  'cpu-gpu': Cpu,
  'memory-network-disk': HardDrive,
  'sensors-battery': Thermometer,
  'ai-agents': Bot,
  'calendar-todo-weather': Calendar,
  'keep-awake': Coffee,
  alerts: Bell,
  integrations: Terminal,
  shortcuts: Keyboard,
};

const DEFAULT_PAGE_ID = GUIDE_CHAPTERS[0]?.id ?? 'getting-started';

function resolveHashTarget(rawHash: string): { pageId: string; anchorId?: string } {
  const clean = rawHash.replace(/^#/, '').trim();
  if (!clean) return { pageId: DEFAULT_PAGE_ID };

  if (clean === 'shortcuts' || clean.startsWith('shortcuts-') || clean === 'secure-event-input') {
    return { pageId: 'shortcuts', anchorId: clean === 'shortcuts' ? undefined : clean };
  }

  for (const ch of GUIDE_CHAPTERS) {
    if (ch.id === clean) {
      return { pageId: ch.id };
    }
    if (clean.startsWith(`${ch.id}-step-`)) {
      return { pageId: ch.id, anchorId: clean };
    }
    for (const opt of ch.options) {
      if (`opt-${slugify(opt.name)}` === clean) {
        return { pageId: ch.id, anchorId: clean };
      }
    }
  }

  return { pageId: DEFAULT_PAGE_ID };
}

function scrollToAnchor(anchorId: string) {
  let tries = 0;
  const attempt = () => {
    const el = document.getElementById(anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (tries < 10) {
      tries += 1;
      window.setTimeout(attempt, 40);
    }
  };
  window.requestAnimationFrame(attempt);
}

export function GuidePage({ siteData }: GuidePageProps) {
  const [activePageId, setActivePageId] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_PAGE_ID;
    return resolveHashTarget(window.location.hash).pageId;
  });
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');
  const [selectedShot, setSelectedShot] = useState<GuideShot | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  const orderedPages = useMemo<ManualNavPage[]>(() => {
    const chapterPages: ManualNavPage[] = GUIDE_CHAPTERS.map((ch) => ({
      id: ch.id,
      title: ch.title,
      cat: ch.cat,
      icon: PAGE_ICONS[ch.id] ?? Command,
      chapter: ch,
    }));
    chapterPages.push({
      id: 'shortcuts',
      title: 'Keyboard Shortcuts',
      cat: 'reference',
      icon: PAGE_ICONS.shortcuts ?? Keyboard,
    });
    return chapterPages;
  }, []);

  const navGroups = useMemo(() => {
    const groups: Array<{ id: string; label: string; pages: ManualNavPage[] }> =
      GUIDE_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => ({
        id: cat.id,
        label: cat.label,
        pages: orderedPages.filter((p) => p.cat === cat.id),
      }));
    groups.push({
      id: 'reference',
      label: 'Reference',
      pages: orderedPages.filter((p) => p.cat === 'reference'),
    });
    return groups.filter((g) => g.pages.length > 0);
  }, [orderedPages]);

  const categoryLabels = useMemo(
    () =>
      Object.fromEntries(GUIDE_CATEGORIES.map((c) => [c.id, c.label])) as Record<string, string>,
    []
  );

  const chapterNumbers = useMemo(
    () =>
      Object.fromEntries(
        GUIDE_CHAPTERS.map((ch, idx) => [ch.id, String(idx + 1).padStart(2, '0')])
      ) as Record<string, string>,
    []
  );

  const currentIndex = useMemo(() => {
    const idx = orderedPages.findIndex((p) => p.id === activePageId);
    return idx >= 0 ? idx : 0;
  }, [orderedPages, activePageId]);

  const currentPage = orderedPages[currentIndex] ?? orderedPages[0];
  const prevPage = currentIndex > 0 ? orderedPages[currentIndex - 1] : null;
  const nextPage = currentIndex < orderedPages.length - 1 ? orderedPages[currentIndex + 1] : null;

  const pageHeadings = useMemo<TocHeading[]>(() => {
    if (currentPage.id === 'shortcuts') return SHORTCUTS_HEADINGS;
    if (currentPage.chapter) return getChapterHeadings(currentPage.chapter);
    return [];
  }, [currentPage]);

  const navigateToPage = useCallback((pageId: string, anchorId?: string) => {
    setActivePageId(pageId);
    setMobileNavOpen(false);
    setMobileTocOpen(false);

    const targetHash = anchorId ?? pageId;
    const nextUrl = `/guide#${targetHash}`;
    if (typeof window !== 'undefined') {
      if (window.location.pathname + window.location.hash !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }
      if (anchorId) {
        scrollToAnchor(anchorId);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, []);

  // Handle initial anchor on mount if URL came in with #opt-... or #chapter-step-2
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const { pageId, anchorId } = resolveHashTarget(window.location.hash);
    setActivePageId(pageId);
    if (anchorId) {
      scrollToAnchor(anchorId);
    }
  }, []);

  // Sync with browser Back/Forward and inline #chapter links
  useEffect(() => {
    const syncFromHash = () => {
      const { pageId, anchorId } = resolveHashTarget(window.location.hash);
      setActivePageId(pageId);
      setMobileNavOpen(false);
      setMobileTocOpen(false);
      if (anchorId) {
        scrollToAnchor(anchorId);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, []);

  // Global ⌘K / Ctrl+K and `/` search shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (selectedShot) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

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
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedShot]);

  // Right-rail "On this page" IntersectionObserver scroll-spy
  useEffect(() => {
    if (pageHeadings.length === 0) {
      setActiveHeadingId('');
      return;
    }

    setActiveHeadingId(pageHeadings[0].id);

    const elements = pageHeadings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top));
        if (visible[0]?.target?.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-18% 0px -65% 0px',
        threshold: [0, 0.25, 0.5],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activePageId, pageHeadings]);

  const handleJumpHeading = useCallback((headingId: string) => {
    setActiveHeadingId(headingId);
    setMobileTocOpen(false);
    const el = document.getElementById(headingId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const renderSidebarNav = () => (
    <nav aria-label="Manual navigation" className="space-y-5">
      {navGroups.map((group) => (
        <div key={group.id}>
          <div className="px-2.5 mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
            {group.label}
          </div>
          <ul className="m-0 p-0 list-none space-y-0.5 border-l border-[var(--hairline)] ml-2.5 pl-2">
            {group.pages.map((page) => {
              const Icon = page.icon;
              const isActive = page.id === activePageId;
              return (
                <li key={page.id}>
                  <a
                    href={`#${page.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToPage(page.id);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={[
                      'group flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] leading-snug transition-colors',
                      isActive
                        ? 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]',
                    ].join(' ')}
                  >
                    <Icon
                      className={[
                        'w-3.5 h-3.5 shrink-0 transition-colors',
                        isActive
                          ? 'text-[var(--accent-primary)]'
                          : 'text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)]',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <span className="truncate">{page.title}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-[calc(100dvh-5rem)]">
      {/* Mobile Sticky Docs Bar (< lg) */}
      <div className="lg:hidden sticky top-[72px] z-30 border-b border-[var(--hairline)] bg-[var(--nav-bg)] backdrop-blur-md">
        <div className="mx-auto max-w-[1380px] px-4 h-12 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen((prev) => !prev);
              setMobileTocOpen(false);
            }}
            aria-expanded={mobileNavOpen}
            className="inline-flex items-center gap-2 min-w-0 text-xs font-medium text-[var(--text-primary)] cursor-pointer"
          >
            {mobileNavOpen ? (
              <X className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" aria-hidden="true" />
            )}
            <span className="truncate">{currentPage.title}</span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search manual"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xs:inline">Search</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileTocOpen((prev) => !prev);
                setMobileNavOpen(false);
              }}
              aria-expanded={mobileTocOpen}
              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-elevated)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ListTree className="w-3.5 h-3.5" aria-hidden="true" />
              <span>On this page</span>
              <ChevronDown
                className={[
                  'w-3.5 h-3.5 transition-transform duration-150',
                  mobileTocOpen ? 'rotate-180' : '',
                ].join(' ')}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Mobile Expandable Left Nav Drawer */}
        {mobileNavOpen ? (
          <div className="border-t border-[var(--hairline)] bg-[var(--bg-canvas)] px-4 py-4 max-h-[65vh] overflow-y-auto docs-scroll">
            {renderSidebarNav()}
          </div>
        ) : null}

        {/* Mobile Expandable On-This-Page Menu */}
        {mobileTocOpen && pageHeadings.length > 0 ? (
          <div className="border-t border-[var(--hairline)] bg-[var(--bg-canvas)] px-4 py-3 max-h-[50vh] overflow-y-auto docs-scroll">
            <ul className="m-0 p-0 list-none space-y-1">
              {pageHeadings.map((h) => (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleJumpHeading(h.id);
                    }}
                    className={[
                      'block py-1.5 text-xs transition-colors',
                      h.level === 3 ? 'pl-3' : '',
                      activeHeadingId === h.id
                        ? 'text-[var(--accent-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {h.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* 3-Column Raycast Manual Desktop Shell */}
      <div className="mx-auto max-w-[1380px] px-4 sm:px-6 pt-6 sm:pt-8 pb-20 sm:pb-28">
        <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_216px] lg:gap-10 xl:gap-12 items-start">
          {/* Left Sticky Navigation Sidebar */}
          <aside
            aria-label="Manual sidebar"
            className="hidden lg:flex flex-col sticky top-24 max-h-[calc(100vh-7rem)]"
          >
            {/* Sidebar ⌘K Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="group w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)]/80 hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-raised)]/60 text-[13px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Search
                  className="w-3.5 h-3.5 text-[var(--text-tertiary)] group-hover:text-[var(--accent-primary)] transition-colors shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">Search manual…</span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded-md text-[10.5px] font-mono bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-tertiary)] shrink-0">
                ⌘K
              </kbd>
            </button>

            {/* Scrollable Navigation Tree */}
            <div className="mt-5 flex-1 overflow-y-auto docs-scroll pr-1">
              {renderSidebarNav()}
            </div>

            {/* Compact Version Footer */}
            <div className="mt-4 pt-3 border-t border-[var(--hairline)] flex items-center justify-between px-2 text-[11.5px] text-[var(--text-tertiary)] shrink-0">
              <span>VibeCheck v{siteData.meta.version}</span>
              <span>macOS {siteData.meta.minMacOS}+</span>
            </div>
          </aside>

          {/* Center Main Prose Column */}
          <div className="min-w-0 max-w-[760px] w-full mx-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentPage.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={EASE_QUICK}
              >
                {currentPage.id === 'shortcuts' ? (
                  <ShortcutsArticle />
                ) : currentPage.chapter ? (
                  <ChapterCard
                    chapter={currentPage.chapter}
                    chapterNumber={chapterNumbers[currentPage.chapter.id] ?? '00'}
                    categoryLabel={categoryLabels[currentPage.chapter.cat] ?? 'Manual'}
                    repo={siteData.meta.repo}
                    onSelectShot={setSelectedShot}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>

            {/* Previous / Next Pagination Cards */}
            <nav
              aria-label="Manual page pagination"
              className="mt-12 pt-8 border-t border-[var(--hairline)] grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {prevPage ? (
                <a
                  href={`#${prevPage.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToPage(prevPage.id);
                  }}
                  className="group flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)]/55 hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-elevated)] px-4 py-3.5 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--text-tertiary)]">
                    <ArrowLeft
                      className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5"
                      aria-hidden="true"
                    />
                    <span>Previous</span>
                  </span>
                  <span className="mt-1 text-sm font-medium text-[var(--text-primary)] truncate">
                    {prevPage.title}
                  </span>
                </a>
              ) : (
                <div className="hidden sm:block" />
              )}

              {nextPage ? (
                <a
                  href={`#${nextPage.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToPage(nextPage.id);
                  }}
                  className="group flex flex-col items-end justify-between text-right rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)]/55 hover:border-[var(--hairline-strong)] hover:bg-[var(--bg-elevated)] px-4 py-3.5 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--text-tertiary)]">
                    <span>Next</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-1 text-sm font-medium text-[var(--text-primary)] truncate max-w-full">
                    {nextPage.title}
                  </span>
                </a>
              ) : null}
            </nav>

            {/* Quiet Edit Link */}
            <div className="mt-6 flex items-center justify-between text-xs text-[var(--text-tertiary)]">
              <span>
                Chapter {currentIndex + 1} of {orderedPages.length}
              </span>
              <a
                href={`https://github.com/${siteData.meta.repo}/blob/main/website/src/guide-data.mjs`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors"
              >
                <span>Suggest an edit on GitHub</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right Sticky "On this page" Rail */}
          <aside
            aria-label="On this page"
            className="hidden xl:block sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto docs-scroll"
          >
            {pageHeadings.length > 0 ? (
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)] mb-2.5">
                  On this page
                </div>
                <ul className="m-0 p-0 list-none border-l border-[var(--hairline)] space-y-0.5">
                  {pageHeadings.map((heading) => {
                    const isActive = activeHeadingId === heading.id;
                    return (
                      <li key={heading.id}>
                        <a
                          href={`#${heading.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            handleJumpHeading(heading.id);
                          }}
                          aria-current={isActive ? 'location' : undefined}
                          className={[
                            'block py-1 text-[12.5px] leading-snug -ml-px border-l-2 transition-colors',
                            heading.level === 3 ? 'pl-5' : 'pl-3',
                            isActive
                              ? 'border-[var(--accent-primary)] text-[var(--text-primary)] font-medium'
                              : 'border-transparent text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]',
                          ].join(' ')}
                        >
                          <span className="line-clamp-2">{heading.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {/* Compact Resources Block */}
            <div className="mt-7 pt-5 border-t border-[var(--hairline)] space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
                Resources
              </div>
              <ul className="m-0 p-0 list-none space-y-1.5 text-[12.5px]">
                <li>
                  <a
                    href="/changelog"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Changelog</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={`https://github.com/${siteData.meta.repo}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>GitHub repository</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={`https://github.com/${siteData.meta.repo}/blob/main/PRIVACY.md`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Privacy Policy</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://buymeacoffee.com/sarojshahi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <Coffee className="w-3 h-3 text-[var(--accent-mid)] shrink-0" aria-hidden="true" />
                    <span>Buy me a coffee</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href="https://sarojshahi.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    <span>Built by Saroj Shahi</span>
                    <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>

      {/* Raycast-style ⌘K Manual Search Modal */}
      <DocsSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={navigateToPage}
        activePageId={activePageId}
      />

      {/* Click-to-zoom Screenshot Lightbox */}
      <ShotLightbox shot={selectedShot} onClose={() => setSelectedShot(null)} />
    </div>
  );
}

export default GuidePage;
