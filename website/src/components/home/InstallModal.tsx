import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Coffee,
  Copy,
  Download,
  ExternalLink,
  FileArchive,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EASE_ENTER, EASE_QUICK } from '../../lib/motion';
import type { SiteData } from '../../types/site';
import { CopyPill } from '../ui/CopyPill';
import { GlassSurface } from '../ui/GlassSurface';
import { VibeMark } from '../ui/VibeMark';

export interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteData: SiteData;
}

type InstallTab = 'homebrew' | 'script' | 'zip';

const HOMEBREW_LINES = [
  'brew tap saroj-shahi/tap',
  'brew trust --cask saroj-shahi/tap/vibecheck',
  'brew install --cask saroj-shahi/tap/vibecheck',
];
const HOMEBREW_BLOCK = HOMEBREW_LINES.join('\n');
const SCRIPT_COMMAND =
  'curl -fsSL https://raw.githubusercontent.com/saroj-shahi/vibecheck/main/scripts/install.sh | bash';
const QUARANTINE_COMMAND = 'xattr -dr com.apple.quarantine /Applications/VibeCheck.app';

const TABS: Array<{ id: InstallTab; label: string; badge?: string }> = [
  { id: 'homebrew', label: 'Homebrew Cask', badge: 'Recommended' },
  { id: 'script', label: 'SHA-256 Script' },
  { id: 'zip', label: 'Direct .zip' },
];

async function copyMultiline(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function InstallModal({ isOpen, onClose, siteData }: InstallModalProps) {
  const titleId = useId();
  const descId = useId();

  const [activeTab, setActiveTab] = useState<InstallTab>('homebrew');
  const [copiedBlock, setCopiedBlock] = useState(false);

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const latestRelease = siteData.releases[0];
  const zipHref =
    latestRelease?.zipUrl || `https://github.com/${siteData.meta.repo}/releases/latest`;
  const releasesHref = `https://github.com/${siteData.meta.repo}/releases/latest`;
  const scriptSourceHref = `https://github.com/${siteData.meta.repo}/blob/main/scripts/install.sh`;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const raf = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  const handleCopyBrewBlock = useCallback(async () => {
    const ok = await copyMultiline(HOMEBREW_BLOCK);
    if (!ok) return;
    setCopiedBlock(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopiedBlock(false), 1800);
  }, []);

  const modalContent = (
    <AnimatePresence>
      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="presentation"
        >
          {/* Frosted Backdrop */}
          <motion.div
            key="install-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            aria-hidden="true"
            className="absolute inset-0 bg-black/55 backdrop-blur-md"
          />

          {/* Spring-Loaded Liquid Glass Dialog */}
          <motion.div
            key="install-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={EASE_ENTER}
            className="relative z-10 w-full max-w-xl"
          >
            <GlassSurface variant="popover" className="p-5 sm:p-6">
              {/* Dialog Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <VibeMark state="brand" size={32} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2
                        id={titleId}
                        className="text-lg sm:text-xl font-medium headline-tight text-[var(--text-primary)]"
                      >
                        Install VibeCheck
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[var(--accent-primary)]/14 text-[var(--accent-primary)] tabular-nums">
                        v{siteData.meta.version}
                      </span>
                    </div>
                    <p
                      id={descId}
                      className="mt-1 text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed text-pretty"
                    >
                      Terminal-first install avoids macOS quarantine so VibeCheck opens immediately
                      without extra Gatekeeper prompts.
                    </p>
                  </div>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close install dialog"
                  className="inline-flex items-center justify-center w-10 h-10 -mr-1.5 -mt-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0 active:scale-[0.96]"
                >
                  <X className="w-4 h-4 stroke-[2]" aria-hidden="true" />
                </button>
              </div>

              {/* Install Method Tabs with layoutId Pill */}
              <div
                role="tablist"
                aria-label="Installation methods"
                className="mt-5 grid grid-cols-3 gap-1 p-1 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-subtle)]"
              >
                {TABS.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={[
                        'relative flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs sm:text-[13px] font-medium cursor-pointer transition-colors active:scale-[0.96]',
                        selected
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                      ].join(' ')}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="install-modal-tab-pill"
                          transition={EASE_QUICK}
                          className="absolute inset-0 -z-10 rounded-xl bg-[var(--glass-bg-hover)] border border-[var(--hairline)] shadow-xs"
                        />
                      ) : null}
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Tab Panel */}
              <div className="mt-4 min-h-[210px]">
                <AnimatePresence mode="wait" initial={false}>
                  {activeTab === 'homebrew' ? (
                    <motion.div
                      key="tab-homebrew"
                      role="tabpanel"
                      aria-label="Homebrew Cask installation"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                          <Terminal className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                          Recommended, includes the bundled <code className="font-mono">vibecheck</code> CLI
                        </span>
                      </div>

                      <div className="relative rounded-2xl border border-[var(--hairline)] bg-[var(--surface-code)] p-4">
                        <pre className="m-0 overflow-x-auto text-xs sm:text-[13px] leading-6 font-mono text-[var(--text-primary)] pr-16">
                          {HOMEBREW_LINES.map((line) => (
                            <div key={line} className="whitespace-nowrap">
                              <span className="select-none text-[var(--accent-primary)] mr-2">$</span>
                              <span>{line}</span>
                            </div>
                          ))}
                        </pre>

                        <button
                          type="button"
                          onClick={() => void handleCopyBrewBlock()}
                          aria-label={
                            copiedBlock ? 'Copied Homebrew commands' : 'Copy all Homebrew commands'
                          }
                          className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--hairline)] bg-[var(--glass-bg-pill)] text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-colors cursor-pointer active:scale-[0.96]"
                        >
                          {copiedBlock ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--accent-primary)] stroke-[2.5]" aria-hidden="true" />
                              <span className="text-[var(--accent-primary)]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="text-xs text-[var(--text-tertiary)] leading-relaxed">
                        Homebrew asks once to trust third-party taps. Update anytime with{' '}
                        <code className="font-mono text-[var(--text-secondary)]">
                          brew upgrade --cask saroj-shahi/tap/vibecheck
                        </code>
                        .
                      </p>
                    </motion.div>
                  ) : null}

                  {activeTab === 'script' ? (
                    <motion.div
                      key="tab-script"
                      role="tabpanel"
                      aria-label="SHA-256 Script installation"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="space-y-3.5"
                    >
                      <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
                        No Homebrew required. Downloads the latest <code className="font-mono">VibeCheck.zip</code> from
                        GitHub Releases, verifies its SHA-256 checksum, and installs into{' '}
                        <code className="font-mono">/Applications</code> (or{' '}
                        <code className="font-mono">~/Applications</code>).
                      </p>

                      <CopyPill command={SCRIPT_COMMAND} className="w-full" />

                      <div className="flex items-center justify-between gap-2 pt-1 text-xs text-[var(--text-tertiary)]">
                        <span>Re-run the same command anytime to update.</span>
                        <a
                          href={scriptSourceHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline shrink-0"
                        >
                          <span>Inspect install.sh</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </motion.div>
                  ) : null}

                  {activeTab === 'zip' ? (
                    <motion.div
                      key="tab-zip"
                      role="tabpanel"
                      aria-label="Direct zip download"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={zipHref}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-primary-mint inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-[13px] font-medium active:scale-[0.96]"
                        >
                          <Download className="w-3.5 h-3.5 stroke-[2.25]" aria-hidden="true" />
                          <span>Download VibeCheck v{siteData.meta.version} (.zip)</span>
                        </a>

                        <a
                          href={releasesHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          <FileArchive className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>GitHub Releases</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>

                      <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-code)] p-3.5 space-y-2.5">
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          Browser downloads are quarantined by macOS. Drag{' '}
                          <strong className="font-semibold text-[var(--text-primary)]">
                            VibeCheck.app
                          </strong>{' '}
                          into <code className="font-mono">/Applications</code>, then clear the
                          quarantine flag once:
                        </p>
                        <CopyPill command={QUARANTINE_COMMAND} compact className="w-full" />
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Trust & System Requirements Footer */}
              <div className="mt-5 pt-4 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-tertiary)]">
                <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                  <span>Universal · macOS {siteData.meta.minMacOS}+ · GPL-3.0</span>
                </span>
                <a
                  href="https://buymeacoffee.com/sarojshahi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <Coffee className="w-3.5 h-3.5 text-[var(--accent-mid)] shrink-0" aria-hidden="true" />
                  <span>Buy me a coffee</span>
                </a>
              </div>
            </GlassSurface>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
}

export default InstallModal;
