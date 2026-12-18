import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  CornerDownLeft,
  Hash,
  Keyboard,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EASE_QUICK } from '../../lib/motion';
import { GlassSurface } from '../ui/GlassSurface';
import { slugify, stepAnchorId } from './ChapterCard';
import { GUIDE_CATEGORIES, GUIDE_CHAPTERS, KEYBOARD_SHORTCUTS } from './types';

export interface DocsSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (pageId: string, anchorId?: string) => void;
  activePageId: string;
}

type SearchKind = 'page' | 'step' | 'option' | 'shortcut';

interface SearchEntry {
  id: string;
  kind: SearchKind;
  pageId: string;
  anchorId?: string;
  title: string;
  subtitle: string;
  breadcrumb: string;
  badge?: string;
  haystack: string;
}

const SUGGESTIONS = ['notch', 'claude', '--json', 'nepali', 'keep awake'];

const QUICK_PAGES: Array<{ pageId: string; title: string; subtitle: string }> = [
  {
    pageId: 'getting-started',
    title: 'Install & First Launch',
    subtitle: 'Homebrew, curl installer & startup defaults',
  },
  {
    pageId: 'vibe-ring',
    title: 'The Vibe Ring & Menu Bar',
    subtitle: 'States, culprit badges & MacBook notch layout',
  },
  {
    pageId: 'command-palette',
    title: '⌘K Command Palette & Clipboard',
    subtitle: 'Type to jump modules, Settings & local snippets',
  },
  {
    pageId: 'ai-agents',
    title: 'AI Agents & Zero-Polling Vibe Hooks',
    subtitle: 'Claude Code, Codex, Antigravity & hook scripts',
  },
  {
    pageId: 'shortcuts',
    title: 'Keyboard Shortcuts',
    subtitle: 'Global, Deck & Settings bindings',
  },
];

export function DocsSearchModal({
  isOpen,
  onClose,
  onSelect,
  activePageId,
}: DocsSearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const categoryLabels = useMemo(
    () => Object.fromEntries(GUIDE_CATEGORIES.map((c) => [c.id, c.label])),
    []
  );

  const searchIndex = useMemo<SearchEntry[]>(() => {
    const entries: SearchEntry[] = [];

    for (const ch of GUIDE_CHAPTERS) {
      const catLabel = categoryLabels[ch.cat] ?? 'Manual';
      entries.push({
        id: `page:${ch.id}`,
        kind: 'page',
        pageId: ch.id,
        title: ch.title,
        subtitle: ch.summary,
        breadcrumb: catLabel,
        badge: ch.shortcut,
        haystack: `${ch.title} ${ch.kicker} ${ch.summary} ${ch.settingsPath} ${ch.keywords} ${ch.shortcut ?? ''}`.toLowerCase(),
      });

      ch.steps.forEach((step, idx) => {
        const cleanTitle = step.title.replace(/`/g, '');
        entries.push({
          id: `step:${ch.id}:${idx}`,
          kind: 'step',
          pageId: ch.id,
          anchorId: stepAnchorId(ch.id, idx),
          title: cleanTitle,
          subtitle: step.detail.replace(/[*`]/g, ''),
          breadcrumb: `${ch.title} › Step ${idx + 1}`,
          haystack: `${cleanTitle} ${step.detail} ${step.code ?? ''} ${ch.title}`.toLowerCase(),
        });
      });

      for (const opt of ch.options) {
        entries.push({
          id: `opt:${ch.id}:${opt.name}`,
          kind: 'option',
          pageId: ch.id,
          anchorId: `opt-${slugify(opt.name)}`,
          title: opt.name,
          subtitle: opt.detail.replace(/[*`]/g, ''),
          breadcrumb: `${ch.title} › ${opt.path}`,
          haystack: `${opt.name} ${opt.path} ${opt.detail} ${ch.title}`.toLowerCase(),
        });
      }
    }

    entries.push({
      id: 'page:shortcuts',
      kind: 'page',
      pageId: 'shortcuts',
      title: 'Keyboard Shortcuts',
      subtitle: 'Global, Deck, and Settings keyboard bindings built into VibeCheck.',
      breadcrumb: 'Reference',
      badge: '⌘K',
      haystack: 'keyboard shortcuts bindings hotkeys command palette secure event input'.toLowerCase(),
    });

    for (const sc of KEYBOARD_SHORTCUTS) {
      entries.push({
        id: `sc:${sc.keys}`,
        kind: 'shortcut',
        pageId: 'shortcuts',
        title: sc.does,
        subtitle: `Context: ${sc.where}`,
        breadcrumb: 'Keyboard Shortcuts',
        badge: sc.keys,
        haystack: `${sc.keys} ${sc.where} ${sc.does} shortcut hotkey`.toLowerCase(),
      });
    }

    return entries;
  }, [categoryLabels]);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return QUICK_PAGES.map<SearchEntry>((item) => ({
        id: `quick:${item.pageId}`,
        kind: 'page',
        pageId: item.pageId,
        title: item.title,
        subtitle: item.subtitle,
        breadcrumb: item.pageId === 'shortcuts' ? 'Reference' : 'Popular guide',
        haystack: '',
      }));
    }

    const tokens = trimmed.split(/\s+/).filter(Boolean);
    const kindWeight: Record<SearchKind, number> = {
      page: 40,
      step: 24,
      option: 18,
      shortcut: 14,
    };

    return searchIndex
      .filter((entry) => tokens.every((tok) => entry.haystack.includes(tok)))
      .map((entry) => {
        const lowerTitle = entry.title.toLowerCase();
        let score = kindWeight[entry.kind];
        if (lowerTitle === trimmed) score += 100;
        else if (lowerTitle.startsWith(trimmed)) score += 60;
        else if (lowerTitle.includes(trimmed)) score += 30;
        if (entry.pageId === activePageId) score += 4;
        return { entry, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 14)
      .map((item) => item.entry);
  }, [query, searchIndex, activePageId]);

  const safeSelected = results.length > 0 ? Math.min(selectedIndex, results.length - 1) : 0;

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIndex(0);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    itemRefs.current[safeSelected]?.scrollIntoView({ block: 'nearest' });
  }, [safeSelected]);

  const handleChoose = (entry: SearchEntry) => {
    onSelect(entry.pageId, entry.anchorId);
    onClose();
  };

  const renderKindIcon = (kind: SearchKind) => {
    if (kind === 'page') return <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />;
    if (kind === 'step') return <Hash className="w-4 h-4 shrink-0" aria-hidden="true" />;
    if (kind === 'option') {
      return <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />;
    }
    return <Keyboard className="w-4 h-4 shrink-0" aria-hidden="true" />;
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="docs-search-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          role="dialog"
          aria-modal="true"
          aria-label="Search VibeCheck manual"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] sm:pt-[14vh] px-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -6 }}
            transition={EASE_QUICK}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl"
          >
            <GlassSurface variant="popover" className="overflow-hidden border border-[var(--hairline-strong)]">
              {/* Top Command Input */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--hairline)]">
                <Search
                  className="w-4 h-4 text-[var(--accent-primary)] shrink-0"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      if (results.length > 0) {
                        setSelectedIndex((prev) => (prev + 1) % results.length);
                      }
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      if (results.length > 0) {
                        setSelectedIndex((prev) => (prev - 1 + results.length) % results.length);
                      }
                    } else if (e.key === 'Enter' && results[safeSelected]) {
                      e.preventDefault();
                      handleChoose(results[safeSelected]);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      if (query) setQuery('');
                      else onClose();
                    }
                  }}
                  placeholder="Search manual chapters, Settings paths, shortcuts, or CLI flags…"
                  aria-label="Search VibeCheck manual"
                  className="w-full bg-transparent text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="p-1 rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close search"
                    className="px-2 py-0.5 rounded-md text-[11px] font-mono border border-[var(--hairline)] bg-[var(--surface-code)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Esc
                  </button>
                )}
              </div>

              {/* Suggestion Chips when empty */}
              {!query.trim() ? (
                <div className="px-4 py-2.5 border-b border-[var(--hairline)] flex flex-wrap items-center gap-1.5 bg-[var(--bg-subtle)]">
                  <span className="text-[11px] font-medium text-[var(--text-tertiary)] mr-1">
                    Try:
                  </span>
                  {SUGGESTIONS.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => {
                        setQuery(term);
                        setSelectedIndex(0);
                        inputRef.current?.focus();
                      }}
                      className="px-2.5 py-0.5 rounded-full text-[11.5px] font-mono border border-[var(--hairline)] bg-[var(--bg-elevated)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--hairline-strong)] transition-colors cursor-pointer"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              ) : null}

              {/* Scrollable Results List */}
              <div
                role="listbox"
                aria-label="Manual search results"
                className="max-h-[54vh] overflow-y-auto docs-scroll p-2 space-y-0.5"
              >
                {results.length === 0 ? (
                  <div className="py-10 px-4 text-center">
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      No manual sections matched &ldquo;{query}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                      Try searching for a module name, Settings path, or CLI command.
                    </p>
                  </div>
                ) : (
                  results.map((entry, idx) => {
                    const isSelected = idx === safeSelected;
                    return (
                      <button
                        key={entry.id}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => handleChoose(entry)}
                        className={[
                          'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer',
                          isSelected
                            ? 'bg-[var(--accent-primary)]/12 text-[var(--text-primary)] border border-[var(--accent-primary)]/25'
                            : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]',
                        ].join(' ')}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span
                            className={[
                              'mt-0.5',
                              isSelected
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--text-tertiary)]',
                            ].join(' ')}
                          >
                            {renderKindIcon(entry.kind)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                                {entry.title}
                              </span>
                              <span className="text-[11px] text-[var(--text-tertiary)] truncate hidden sm:inline">
                                {entry.breadcrumb}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                              {entry.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {entry.badge ? (
                            <kbd className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-secondary)]">
                              {entry.badge}
                            </kbd>
                          ) : null}
                          {isSelected ? (
                            <CornerDownLeft
                              className="w-3.5 h-3.5 text-[var(--accent-primary)]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Raycast-style Footer Shortcut Legend */}
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[var(--hairline)] bg-[var(--bg-subtle)] text-[11px] text-[var(--text-tertiary)]">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-code)] border border-[var(--hairline)] font-mono">
                      ↑↓
                    </kbd>
                    <span>Navigate</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-code)] border border-[var(--hairline)] font-mono">
                      ↵
                    </kbd>
                    <span>Open</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-code)] border border-[var(--hairline)] font-mono">
                      Esc
                    </kbd>
                    <span>Close</span>
                  </span>
                </div>
                <span className="tabular-nums hidden sm:inline">
                  {results.length} {results.length === 1 ? 'result' : 'results'}
                </span>
              </div>
            </GlassSurface>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default DocsSearchModal;
