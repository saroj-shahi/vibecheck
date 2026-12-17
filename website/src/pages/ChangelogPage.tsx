import { motion } from 'framer-motion';
import {
  Check,
  Download,
  ExternalLink,
  GitBranch,
  History,
  Link2,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ReleaseMarkdown } from '../components/changelog/ReleaseMarkdown';
import { CopyPill } from '../components/ui/CopyPill';
import { GlassSurface } from '../components/ui/GlassSurface';
import { VibeMark } from '../components/ui/VibeMark';
import {
  EASE_ENTER,
  HERO_CONTAINER_VARIANTS,
  HERO_ITEM_VARIANTS,
  VIEWPORT_ONCE,
} from '../lib/motion';
import type { ReleaseItem, SiteData } from '../types/site';

export interface ChangelogPageProps {
  siteData: SiteData;
  releases: ReleaseItem[];
  isRefreshing: boolean;
}

interface GitHubReleaseAsset {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleaseApiItem {
  tag_name?: string;
  name?: string;
  published_at?: string;
  body?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

function formatReleaseDate(isoDate: string): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function normalizeGitHubReleases(
  items: GitHubReleaseApiItem[],
  repo: string
): ReleaseItem[] {
  return items
    .filter((rel) => !rel.draft && !rel.prerelease)
    .map((rel) => {
      const zipAsset = (rel.assets ?? []).find((asset) =>
        String(asset.name ?? '')
          .toLowerCase()
          .endsWith('.zip')
      );
      return {
        tagName: rel.tag_name ?? '',
        name: rel.name || rel.tag_name || 'Release',
        publishedAt: rel.published_at ?? '',
        body: rel.body ?? '',
        htmlUrl: rel.html_url || `https://github.com/${repo}/releases`,
        zipUrl: zipAsset?.browser_download_url ?? '',
      };
    })
    .filter((rel) => Boolean(rel.tagName));
}

export function ChangelogPage({
  siteData,
  releases,
  isRefreshing,
}: ChangelogPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedAnchorTag, setCopiedAnchorTag] = useState<string | null>(null);
  const [manualReleases, setManualReleases] = useState<ReleaseItem[] | null>(
    null
  );
  const [isCheckingManually, setIsCheckingManually] = useState(false);
  const [checkFeedback, setCheckFeedback] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveReleases = useMemo(() => {
    if (manualReleases && manualReleases.length > 0) return manualReleases;
    return releases;
  }, [manualReleases, releases]);

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return effectiveReleases;
    const tokens = q.split(/\s+/).filter(Boolean);
    return effectiveReleases.filter((rel) => {
      const haystack = `${rel.tagName} ${rel.name} ${formatReleaseDate(rel.publishedAt)} ${rel.body}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [effectiveReleases, searchQuery]);

  // Global `/` to focus search
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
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
  }, []);

  const handleCopyAnchor = useCallback(async (tagName: string) => {
    const url = `${window.location.origin}/changelog#${encodeURIComponent(tagName)}`;
    try {
      await navigator.clipboard.writeText(url);
      window.history.replaceState(
        null,
        '',
        `/changelog#${encodeURIComponent(tagName)}`
      );
      setCopiedAnchorTag(tagName);
      window.setTimeout(() => {
        setCopiedAnchorTag((prev) => (prev === tagName ? null : prev));
      }, 1800);
    } catch {
      window.location.hash = tagName;
    }
  }, []);

  const handleCheckGitHub = useCallback(async () => {
    if (isCheckingManually) return;
    setIsCheckingManually(true);
    setCheckFeedback(null);

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);

    try {
      const response = await fetch(
        `https://api.github.com/repos/${siteData.meta.repo}/releases?per_page=20`,
        {
          headers: { Accept: 'application/vnd.github+json' },
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        setCheckFeedback(
          `GitHub API responded with status ${response.status}. Open GitHub Releases directly to browse full notes.`
        );
        return;
      }

      const payload = (await response.json()) as GitHubReleaseApiItem[];
      const parsed = normalizeGitHubReleases(
        Array.isArray(payload) ? payload : [],
        siteData.meta.repo
      );

      if (parsed.length > 0) {
        setManualReleases(parsed);
        setCheckFeedback(null);
      } else {
        setCheckFeedback(
          'No published releases were returned by GitHub yet. Check GitHub Releases directly.'
        );
      }
    } catch {
      setCheckFeedback(
        'Could not reach api.github.com right now (offline or blocked). Showing locally synced app metadata.'
      );
    } finally {
      window.clearTimeout(timer);
      setIsCheckingManually(false);
    }
  }, [isCheckingManually, siteData.meta.repo]);

  const busyRefreshing = isRefreshing || isCheckingManually;
  const repoUrl = `https://github.com/${siteData.meta.repo}`;
  const releasesUrl = `${repoUrl}/releases`;
  const latestUrl = `${repoUrl}/releases/latest`;
  const latestTag = effectiveReleases[0]?.tagName;

  return (
    <div className="px-4 sm:px-6 pt-12 sm:pt-16 pb-20 sm:pb-28">
      <div className="mx-auto max-w-4xl">
        {/* Hero Header */}
        <motion.section
          variants={HERO_CONTAINER_VARIANTS}
          initial="hidden"
          animate="visible"
          className="text-center max-w-3xl mx-auto"
        >
          <motion.div
            variants={HERO_ITEM_VARIANTS}
            className="flex justify-center"
          >
            <GlassSurface
              variant="pill"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              <VibeMark state="brand" size={14} />
              <span>Release History · {siteData.meta.repo}</span>
              {busyRefreshing ? (
                <span className="inline-flex items-center gap-1 text-[var(--accent-primary)]">
                  <RefreshCw
                    className="w-3 h-3 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Syncing</span>
                </span>
              ) : null}
            </GlassSurface>
          </motion.div>

          <motion.h1
            variants={HERO_ITEM_VARIANTS}
            className="mt-5 text-4xl sm:text-5xl md:text-[56px] font-medium headline-tight leading-[1.06] text-[var(--text-primary)]"
          >
            Changelog
          </motion.h1>

          <motion.p
            variants={HERO_ITEM_VARIANTS}
            className="mt-4 text-base sm:text-[17px] leading-relaxed text-[var(--text-secondary)] max-w-2xl mx-auto"
          >
            Every feature, performance gain, and native macOS refinement shipped
            in VibeCheck — synced from GitHub Releases. Current build:{' '}
            <strong className="font-semibold text-[var(--text-primary)] tabular-nums">
              v{siteData.meta.version}
            </strong>
            .
          </motion.p>

          {/* Live Homebrew Upgrade Pill */}
          <motion.div
            variants={HERO_ITEM_VARIANTS}
            className="mt-6 flex justify-center"
          >
            <CopyPill
              command="brew upgrade --cask saroj-shahi/tap/vibecheck"
              label="Upgrade"
            />
          </motion.div>

          {/* Search / Filter Bar */}
          <motion.div
            variants={HERO_ITEM_VARIANTS}
            className="mt-6 max-w-xl mx-auto"
          >
            <GlassSurface
              variant="pill"
              className="flex items-center gap-3 px-4 py-2.5 sm:px-5"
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
                placeholder="Filter release notes by version, feature, or fix…"
                aria-label="Search release notes"
                className="w-full bg-transparent text-sm sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />

              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear release filter"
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
                {effectiveReleases.length > 0 ? (
                  <>
                    Showing{' '}
                    <strong className="font-semibold text-[var(--text-secondary)]">
                      {filteredReleases.length}
                    </strong>{' '}
                    of {effectiveReleases.length}{' '}
                    {effectiveReleases.length === 1 ? 'release' : 'releases'}
                  </>
                ) : (
                  <>
                    Synced locally ·{' '}
                    <strong className="font-semibold text-[var(--text-secondary)]">
                      v{siteData.meta.version}
                    </strong>{' '}
                    (Build {siteData.meta.buildNumber})
                  </>
                )}
              </span>

              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline cursor-pointer font-medium"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Clear filter
                </button>
              ) : (
                <a
                  href={releasesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  <span>GitHub Releases</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </motion.div>
        </motion.section>

        {/* Timeline Section */}
        <section className="mt-10 sm:mt-14" aria-label="Release timeline">
          {effectiveReleases.length === 0 ? (
            /* Graceful Offline / 0-Releases Fallback State */
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={EASE_ENTER}
              className="relative md:pl-10"
            >
              {/* Timeline Rail Accent */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute left-3 top-6 bottom-6 w-px bg-gradient-to-b from-[var(--accent-primary)]/60 via-[var(--hairline)] to-transparent"
              />
              <span
                aria-hidden="true"
                className="hidden md:flex absolute left-[5px] top-7 w-[15px] h-[15px] rounded-full bg-[var(--accent-primary)]/20 border border-[var(--accent-primary)] items-center justify-center"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)]" />
              </span>

              <GlassSurface variant="card" className="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--hairline)]">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] border border-[var(--accent-primary)]/25 tabular-nums">
                      <Package className="w-3.5 h-3.5" aria-hidden="true" />
                      v{siteData.meta.version}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--bg-subtle)] border border-[var(--hairline)] text-[var(--text-secondary)]">
                      <Sparkles
                        className="w-3 h-3 text-[var(--accent-primary)]"
                        aria-hidden="true"
                      />
                      Synced from Info.plist
                    </span>
                  </div>

                  <span className="text-xs font-mono text-[var(--text-tertiary)] tabular-nums">
                    Build {siteData.meta.buildNumber} · macOS{' '}
                    {siteData.meta.minMacOS}+
                  </span>
                </div>

                <div className="mt-5">
                  <h2 className="text-2xl sm:text-[26px] font-medium headline-tight text-[var(--text-primary)]">
                    VibeCheck v{siteData.meta.version}
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                    {busyRefreshing
                      ? 'Checking GitHub Releases for the latest release notes and download artifacts…'
                      : 'Live GitHub release notes were unavailable when this bundle was built (offline or API rate-limited). Your local app metadata is synced and up to date — click below to check GitHub Releases or view the full release feed directly.'}
                  </p>

                  {/* Key Synced Metadata Cards */}
                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl p-3.5 border border-[var(--hairline)] bg-[var(--bg-subtle)]">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                        App Version
                      </div>
                      <div className="mt-1 text-lg font-bold font-mono text-[var(--text-primary)] tabular-nums">
                        v{siteData.meta.version}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] tabular-nums">
                        Build {siteData.meta.buildNumber}
                      </div>
                    </div>

                    <div className="rounded-2xl p-3.5 border border-[var(--hairline)] bg-[var(--bg-subtle)]">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                        Platform
                      </div>
                      <div className="mt-1 text-lg font-bold text-[var(--text-primary)] tabular-nums">
                        macOS {siteData.meta.minMacOS}+
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Apple Silicon &amp; Intel
                      </div>
                    </div>

                    <div className="rounded-2xl p-3.5 border border-[var(--hairline)] bg-[var(--bg-subtle)]">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
                        Modules Shipped
                      </div>
                      <div className="mt-1 text-lg font-bold text-[var(--text-primary)] tabular-nums">
                        {siteData.modules.length || 11} Native Modules
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        Open-source GPL-3.0
                      </div>
                    </div>
                  </div>

                  {checkFeedback ? (
                    <p
                      role="status"
                      className="mt-4 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    >
                      {checkFeedback}
                    </p>
                  ) : null}

                  <div className="mt-6 pt-5 border-t border-[var(--hairline)] flex flex-wrap items-center gap-3">
                    <a
                      href={releasesUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary-mint inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold"
                    >
                      <span>View Releases on GitHub</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleCheckGitHub()}
                      disabled={busyRefreshing}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium border border-[var(--hairline)] bg-[var(--glass-bg-pill)] text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <RefreshCw
                        className={[
                          'w-3.5 h-3.5 text-[var(--accent-primary)]',
                          busyRefreshing ? 'animate-spin' : '',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                      <span>
                        {busyRefreshing
                          ? 'Checking GitHub…'
                          : 'Check GitHub Releases'}
                      </span>
                    </button>

                    <a
                      href={latestUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Latest Release</span>
                    </a>
                  </div>
                </div>
              </GlassSurface>
            </motion.div>
          ) : filteredReleases.length === 0 ? (
            /* Empty Search State */
            <GlassSurface variant="card" className="p-8 sm:p-10 text-center">
              <div className="mx-auto w-12 h-12 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-tertiary)]">
                <History className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-xl font-medium headline-tight text-[var(--text-primary)]">
                No matching releases
              </h2>
              <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                No release notes matched{' '}
                <span className="font-mono text-[var(--text-primary)]">
                  &ldquo;{searchQuery}&rdquo;
                </span>
                . Try searching by version number or clear your filter.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  className="btn-primary-mint inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  Show all releases
                </button>
              </div>
            </GlassSurface>
          ) : (
            /* Vertical Liquid Glass Timeline Rail */
            <div className="relative space-y-6 md:space-y-8">
              {/* Continuous Timeline Rail */}
              <div
                aria-hidden="true"
                className="hidden md:block absolute left-[15px] top-6 bottom-6 w-px bg-gradient-to-b from-[var(--accent-primary)]/60 via-[var(--hairline)] to-transparent"
              />

              {filteredReleases.map((rel) => {
                const isLatest = rel.tagName === latestTag;
                const formattedDate = formatReleaseDate(rel.publishedAt);
                const isCopied = copiedAnchorTag === rel.tagName;

                return (
                  <motion.article
                    key={rel.tagName}
                    id={rel.tagName}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={EASE_ENTER}
                    className="relative md:pl-12 scroll-mt-24"
                  >
                    {/* Timeline Node */}
                    <span
                      aria-hidden="true"
                      className={[
                        'hidden md:flex absolute left-[8px] top-7 w-[15px] h-[15px] rounded-full items-center justify-center border',
                        isLatest
                          ? 'bg-[var(--accent-primary)]/20 border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-elevated)] border-[var(--hairline)]',
                      ].join(' ')}
                    >
                      <span
                        className={[
                          'rounded-full',
                          isLatest
                            ? 'w-2 h-2 bg-[var(--accent-primary)]'
                            : 'w-1.5 h-1.5 bg-[var(--text-tertiary)]',
                        ].join(' ')}
                      />
                    </span>

                    <GlassSurface variant="card" className="p-5 sm:p-7">
                      {/* Release Card Header */}
                      <header className="pb-5 border-b border-[var(--hairline)]">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={[
                                'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold tabular-nums border',
                                isLatest
                                  ? 'bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] border-[var(--accent-primary)]/25'
                                  : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border-[var(--hairline)]',
                              ].join(' ')}
                            >
                              <GitBranch
                                className="w-3 h-3"
                                aria-hidden="true"
                              />
                              {rel.tagName}
                            </span>

                            {isLatest ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]">
                                Latest
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-2">
                            <time
                              dateTime={rel.publishedAt || undefined}
                              className="text-xs font-mono text-[var(--text-tertiary)] tabular-nums"
                            >
                              {formattedDate || 'Published on GitHub'}
                            </time>

                            <button
                              type="button"
                              onClick={() => void handleCopyAnchor(rel.tagName)}
                              aria-label={`Copy link to release ${rel.tagName}`}
                              title="Copy link to release"
                              className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-colors cursor-pointer"
                            >
                              {isCopied ? (
                                <Check
                                  className="w-3.5 h-3.5 text-[var(--accent-primary)]"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Link2
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </div>
                        </div>

                        <h2 className="mt-3.5 text-xl sm:text-2xl font-medium headline-tight text-[var(--text-primary)]">
                          {rel.name || rel.tagName}
                        </h2>
                      </header>

                      {/* Safe Rendered Markdown Release Body */}
                      <div className="mt-5">
                        <ReleaseMarkdown
                          markdown={rel.body}
                          repo={siteData.meta.repo}
                        />
                      </div>

                      {/* Action Footer */}
                      <footer className="mt-6 pt-5 border-t border-[var(--hairline)] flex flex-wrap items-center gap-2.5">
                        {rel.zipUrl ? (
                          <a
                            href={rel.zipUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={[
                              'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-[13px] font-semibold transition-colors',
                              isLatest
                                ? 'btn-primary-mint'
                                : 'border border-[var(--hairline)] bg-[var(--glass-bg-pill)] text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)]',
                            ].join(' ')}
                          >
                            <Download
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>Download .zip</span>
                          </a>
                        ) : null}

                        <a
                          href={rel.htmlUrl || releasesUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-[13px] font-medium border border-[var(--hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-colors"
                        >
                          <span>View on GitHub</span>
                          <ExternalLink
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      </footer>
                    </GlassSurface>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default ChangelogPage;
