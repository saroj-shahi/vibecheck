import { motion } from 'framer-motion';
import { Coffee, Download, Github, Moon, Scale, Sun, Users } from 'lucide-react';
import type { MouseEvent } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { EASE_QUICK } from '../../lib/motion';
import type { SiteData } from '../../types/site';
import { CopyPill } from '../ui/CopyPill';
import { GlassSurface } from '../ui/GlassSurface';
import { VibeMark } from '../ui/VibeMark';

export interface FooterProps {
  siteData: SiteData;
  onOpenInstall: () => void;
  onNavigate: (href: string) => void;
}

const HOMEBREW_CMD = 'brew install --cask saroj-shahi/tap/vibecheck';
const OWNER_URL = 'https://sarojshahi.com';
const COFFEE_URL = 'https://buymeacoffee.com/sarojshahi';

export function Footer({ siteData, onOpenInstall, onNavigate }: FooterProps) {
  const { theme, setTheme } = useTheme();
  const { meta } = siteData;
  const repoUrl = `https://github.com/${meta.repo}`;

  const handleInternalLink = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(href);
  };

  return (
    <footer className="relative z-10 mt-24 sm:mt-32 pb-12 px-4 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Final minimal Liquid Glass CTA */}
        <GlassSurface
          variant="panel"
          className="px-6 py-10 sm:px-10 sm:py-12 text-center"
        >
          <div className="mx-auto max-w-2xl flex flex-col items-center gap-5">
            <VibeMark state="brand" size={40} />
            <h2 className="headline-tight text-2xl sm:text-3xl font-medium text-[var(--text-primary)]">
              Check your Mac&rsquo;s vibe in one click
            </h2>
            <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] max-w-lg leading-relaxed">
              Native SwiftUI and AppKit. Under 15 MB of memory. Free, local-first and open source
              under GPL-3.0, for macOS {meta.minMacOS} or later.
            </p>

            <div className="mt-1 flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={onOpenInstall}
                className="btn-primary-mint inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full text-sm font-medium cursor-pointer w-full sm:w-auto"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Download for macOS</span>
              </button>

              <CopyPill
                command={HOMEBREW_CMD}
                className="h-11 w-full sm:w-auto sm:max-w-[392px]"
              />
            </div>

            <p className="mt-1 text-xs sm:text-[13px] text-[var(--text-tertiary)] flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
              <span>Free forever with no ads or tracking. If VibeCheck saves you time,</span>
              <a
                href={COFFEE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] font-medium hover:border-[var(--hairline-strong)] hover:bg-[var(--glass-bg-hover)] transition-colors"
              >
                <Coffee className="w-3.5 h-3.5 text-[var(--accent-mid)] shrink-0" aria-hidden="true" />
                <span>Buy me a coffee</span>
              </a>
            </p>
          </div>
        </GlassSurface>

        {/* Bottom bar: brand + owner credits + links + Light/Dark toggle */}
        <div className="flex flex-col xl:flex-row items-center justify-between gap-4 pt-2 border-t border-[var(--hairline)] text-xs sm:text-[13px] text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center justify-center xl:justify-start gap-x-3 gap-y-2">
            <a
              href="/"
              onClick={(e) => handleInternalLink(e, '/')}
              className="inline-flex items-center gap-2 font-semibold text-[var(--text-primary)] hover:opacity-85 transition-opacity"
            >
              <VibeMark state="brand" size={18} />
              <span>VibeCheck</span>
            </a>
            <span className="tabular-nums text-[var(--text-tertiary)]">
              v{meta.version} for macOS {meta.minMacOS}+
            </span>
            <span className="text-[var(--text-tertiary)]" aria-hidden="true">
              ·
            </span>
            <span className="text-[var(--text-tertiary)]">
              Built by{' '}
              <a
                href={OWNER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline decoration-[var(--hairline-strong)] underline-offset-4 transition-colors"
              >
                Saroj Shahi
              </a>{' '}
              © 2026
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <a
              href={COFFEE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Coffee className="w-3.5 h-3.5 text-[var(--accent-mid)]" aria-hidden="true" />
              <span>Buy me a coffee</span>
            </a>
            <a
              href={repoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              <Github className="w-3.5 h-3.5" aria-hidden="true" />
              <span>GitHub</span>
            </a>
            <a
              href={`${repoUrl}/graphs/contributors`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Contributors</span>
            </a>
            <a
              href={`${repoUrl}/blob/main/LICENSE`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              <span>GPL-3.0</span>
            </a>

            {/* Tactile Light / Dark Mode Toggle */}
            <div
              role="group"
              aria-label="Color theme"
              className="liquid-glass liquid-glass--pill inline-flex items-center p-0.5 gap-0.5"
            >
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={theme === 'dark'}
                aria-label="Switch to Obsidian Dark theme"
                className={[
                  'relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors',
                  theme === 'dark'
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {theme === 'dark' ? (
                  <motion.span
                    layoutId="footer-theme-pill"
                    transition={EASE_QUICK}
                    className="absolute inset-0 -z-10 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--hairline)]"
                  />
                ) : null}
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Dark</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={theme === 'light'}
                aria-label="Switch to Alabaster Light theme"
                className={[
                  'relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors',
                  theme === 'light'
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-tertiary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {theme === 'light' ? (
                  <motion.span
                    layoutId="footer-theme-pill"
                    transition={EASE_QUICK}
                    className="absolute inset-0 -z-10 rounded-full bg-[var(--glass-bg-hover)] border border-[var(--hairline)]"
                  />
                ) : null}
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Light</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
