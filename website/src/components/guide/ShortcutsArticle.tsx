import { Check, ChevronRight, Command, Link2, Search, ShieldAlert, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { TocHeading } from './ChapterCard';
import { KEYBOARD_SHORTCUTS, type KeyboardShortcut } from './types';

export const SHORTCUTS_HEADINGS: TocHeading[] = [
  { id: 'shortcuts-anywhere', label: 'Anywhere (Global)', level: 2 },
  { id: 'shortcuts-deck', label: 'Inside the Deck', level: 2 },
  { id: 'shortcuts-settings', label: 'Settings Window', level: 2 },
  { id: 'secure-event-input', label: 'Secure Event Input', level: 2 },
];

type ShortcutGroupId = 'anywhere' | 'deck' | 'settings';

const GROUPS: Array<{
  id: ShortcutGroupId;
  anchorId: string;
  title: string;
  description: string;
}> = [
  {
    id: 'anywhere',
    anchorId: 'shortcuts-anywhere',
    title: 'Anywhere (Global)',
    description: 'System-wide hotkeys that summon modules or Keep Awake from any app.',
  },
  {
    id: 'deck',
    anchorId: 'shortcuts-deck',
    title: 'Inside the Deck',
    description: 'Keyboard navigation, Command Palette, and quick actions while the Deck is open.',
  },
  {
    id: 'settings',
    anchorId: 'shortcuts-settings',
    title: 'Settings Window',
    description: 'Search controls, toggle the sidebar, and reorder menu bar items.',
  },
];

function groupForShortcut(sc: KeyboardShortcut): ShortcutGroupId {
  const ctx = sc.where.toLowerCase();
  if (ctx.startsWith('anywhere')) return 'anywhere';
  if (ctx.startsWith('deck')) return 'deck';
  return 'settings';
}

export function ShortcutsArticle() {
  const [filter, setFilter] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyLink = useCallback(async () => {
    const url = `${window.location.origin}/guide#shortcuts`;
    try {
      await navigator.clipboard.writeText(url);
      window.history.replaceState(null, '', '/guide#shortcuts');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.hash = 'shortcuts';
    }
  }, []);

  const filteredGroups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return GROUPS.map((group) => {
      const items = KEYBOARD_SHORTCUTS.filter((sc) => {
        if (groupForShortcut(sc) !== group.id) return false;
        if (!q) return true;
        return `${sc.keys} ${sc.where} ${sc.does}`.toLowerCase().includes(q);
      });
      return { ...group, items };
    }).filter((g) => g.items.length > 0);
  }, [filter]);

  return (
    <article id="shortcuts" className="scroll-mt-28">
      {/* Breadcrumb + Copy Link */}
      <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-tertiary)]">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0">
          <span className="shrink-0">Manual</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="text-[var(--text-secondary)] shrink-0">Reference</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60" aria-hidden="true" />
          <span className="text-[var(--text-primary)] font-medium truncate">
            Keyboard Shortcuts
          </span>
        </nav>

        <button
          type="button"
          onClick={() => void handleCopyLink()}
          aria-label="Copy direct link to Keyboard Shortcuts"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-elevated)]/70 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--hairline-strong)] transition-colors cursor-pointer shrink-0"
        >
          {copied ? (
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
          <Command className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="text-[var(--text-tertiary)]">Reference</span>
        </div>

        <h1 className="mt-2.5 text-3xl sm:text-[36px] font-semibold headline-tight tracking-[-0.025em] leading-[1.12] text-[var(--text-primary)]">
          Keyboard Shortcuts
        </h1>

        <p className="mt-3.5 text-[16px] leading-[1.65] text-[var(--text-secondary)] text-pretty">
          Global, Deck, and Settings keyboard bindings built into VibeCheck so you can inspect
          modules, run actions, and manage Keep Awake without touching your trackpad.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--hairline)] text-[var(--text-secondary)]">
            Settings › Shortcuts
          </span>
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-mono text-[var(--text-tertiary)] bg-[var(--surface-code)] border border-[var(--hairline)] tabular-nums">
            {KEYBOARD_SHORTCUTS.length} bindings
          </span>
        </div>

        {/* Inline Shortcut Filter */}
        <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)]/65 px-3.5 py-2 focus-within:border-[var(--accent-primary)]/60 transition-colors max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--text-tertiary)] shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter shortcuts by key, context, or action…"
            aria-label="Filter keyboard shortcuts"
            className="w-full bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />
          {filter ? (
            <button
              type="button"
              onClick={() => setFilter('')}
              aria-label="Clear shortcut filter"
              className="p-0.5 rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </header>

      {/* Grouped Shortcut Tables */}
      <div className="mt-8 space-y-9">
        {filteredGroups.length === 0 ? (
          <div className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)]/45 p-6 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No shortcuts matched <span className="font-mono text-[var(--text-primary)]">&ldquo;{filter}&rdquo;</span>.
            </p>
          </div>
        ) : (
          filteredGroups.map((group) => (
            <section key={group.id} id={group.anchorId} className="scroll-mt-28">
              <div className="pb-2.5 border-b border-[var(--hairline)]">
                <h2 className="text-lg font-semibold headline-tight text-[var(--text-primary)]">
                  {group.title}
                </h2>
                <p className="mt-1 text-[13.5px] text-[var(--text-tertiary)]">
                  {group.description}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)]/45 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--hairline)] bg-[var(--bg-subtle)] text-[11px] font-medium text-[var(--text-tertiary)]">
                        <th scope="col" className="py-2.5 px-4">
                          Shortcut
                        </th>
                        <th scope="col" className="py-2.5 px-4">
                          Context
                        </th>
                        <th scope="col" className="py-2.5 px-4">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline)]">
                      {group.items.map((sc) => (
                        <tr
                          key={sc.keys}
                          className="hover:bg-[var(--bg-subtle)] transition-colors"
                        >
                          <td className="py-3 px-4 align-top whitespace-nowrap">
                            <kbd className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-medium bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-primary)]">
                              {sc.keys}
                            </kbd>
                          </td>
                          <td className="py-3 px-4 align-top whitespace-nowrap">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11.5px] font-mono text-[var(--text-secondary)] bg-[var(--surface-code)] border border-[var(--hairline)]">
                              {sc.where}
                            </span>
                          </td>
                          <td className="py-3 px-4 align-top text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                            {sc.does}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          ))
        )}
      </div>

      {/* Secure Event Input Callout */}
      <section id="secure-event-input" aria-label="Secure Event Input notice" className="mt-9 scroll-mt-28">
        <div className="rounded-xl border border-[var(--hairline-strong)] border-l-[3px] border-l-[var(--accent-mid)] bg-[var(--bg-elevated)]/60 px-4 py-3.5 flex items-start gap-3">
          <ShieldAlert
            className="w-4 h-4 text-[var(--accent-mid)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] m-0">
            <strong className="font-semibold text-[var(--text-primary)]">
              Secure Event Input:{' '}
            </strong>
            Whenever another macOS app holds Secure Event Input (such as a password prompt or
            terminal sudo input), macOS pauses global hotkeys and the Deck shows a status pill
            explaining why.
          </p>
        </div>
      </section>
    </article>
  );
}

export default ShortcutsArticle;
