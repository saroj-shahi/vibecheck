import { motion } from 'framer-motion';
import { Coffee, Download, Star } from 'lucide-react';
import type { MouseEvent } from 'react';
import { EASE_QUICK } from '../../lib/motion';
import { GlassSurface } from '../ui/GlassSurface';
import { VibeMark } from '../ui/VibeMark';

export type AppRoute = '/' | '/guide' | '/changelog';

export interface NavbarProps {
  activeRoute: AppRoute;
  onNavigate: (href: string) => void;
  starsCount: number | null;
  repo: string;
  onOpenInstall: () => void;
}

const NAV_LINKS: Array<{ label: string; href: string; matchRoute?: AppRoute }> = [
  { label: 'Features', href: '/#features', matchRoute: '/' },
  { label: 'Changelog', href: '/changelog', matchRoute: '/changelog' },
  { label: 'Docs', href: '/guide', matchRoute: '/guide' },
];

function formatStars(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return count.toLocaleString();
}

export function Navbar({
  activeRoute,
  onNavigate,
  starsCount,
  repo,
  onOpenInstall,
}: NavbarProps) {
  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <header className="sticky top-4 z-40 px-3 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <GlassSurface
          as="nav"
          variant="pill"
          aria-label="Primary navigation"
          className="flex items-center justify-between gap-1 sm:gap-2 px-2 py-1.5 sm:px-4 sm:py-2.5"
        >
          {/* Brand Lockup */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2 pl-1 pr-1 sm:pr-2 py-1 rounded-full transition-opacity hover:opacity-90 shrink-0"
            aria-label="VibeCheck home"
          >
            <VibeMark state="brand" size={24} />
            <span className="hidden sm:inline font-[var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
              VibeCheck
            </span>
          </a>

          {/* Exactly 3 Navigation Links */}
          <div className="flex items-center gap-0.5 sm:gap-1 min-w-0" role="list">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === '/#features'
                  ? false
                  : item.matchRoute === activeRoute;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'relative px-2 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-colors',
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={EASE_QUICK}
                      className="absolute inset-0 -z-10 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--hairline)]"
                    />
                  ) : null}
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Right Actions: Support + Live GitHub Stars + Download CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href="https://buymeacoffee.com/sarojshahi"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Buy me a coffee to support VibeCheck"
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-subtle)] border border-[var(--hairline)] transition-colors"
            >
              <Coffee className="w-3.5 h-3.5 text-[var(--accent-mid)]" aria-hidden="true" />
              <span>Support</span>
            </a>

            <a
              href={`https://github.com/${repo}`}
              target="_blank"
              rel="noreferrer"
              aria-label={
                starsCount !== null
                  ? `Star VibeCheck on GitHub (${starsCount} stars)`
                  : 'Star VibeCheck on GitHub'
              }
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-subtle)] border border-[var(--hairline)] transition-colors tabular-nums"
            >
              <Star className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{starsCount !== null ? formatStars(starsCount) : 'Star'}</span>
            </a>

            <button
              type="button"
              onClick={onOpenInstall}
              className="btn-primary-mint inline-flex items-center gap-1.5 h-8 sm:h-9 px-3 sm:px-4 rounded-full text-xs sm:text-[13px] font-medium whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Download for macOS</span>
              <span className="sm:hidden">Download</span>
            </button>
          </div>
        </GlassSurface>
      </div>
    </header>
  );
}

export default Navbar;
