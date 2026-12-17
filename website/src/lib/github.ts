import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReleaseItem } from '../types/site';

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const FETCH_TIMEOUT_MS = 6000;

interface CachedGitHubPayload {
  fetchedAt: number;
  starsCount: number | null;
  releases: ReleaseItem[];
}

function getCacheKey(repo: string): string {
  return `vibecheck:gh:${repo}`;
}

function readCache(repo: string): CachedGitHubPayload | null {
  try {
    const raw = localStorage.getItem(getCacheKey(repo));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedGitHubPayload>;
    if (typeof parsed.fetchedAt !== 'number') return null;
    return {
      fetchedAt: parsed.fetchedAt,
      starsCount: typeof parsed.starsCount === 'number' ? parsed.starsCount : null,
      releases: Array.isArray(parsed.releases) ? parsed.releases : [],
    };
  } catch {
    return null;
  }
}

function writeCache(repo: string, payload: CachedGitHubPayload): void {
  try {
    localStorage.setItem(getCacheKey(repo), JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

async function fetchJsonWithTimeout<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  const onParentAbort = () => controller.abort();
  signal?.addEventListener('abort', onParentAbort);

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

interface RawGitHubRepo {
  stargazers_count?: number;
}

interface RawGitHubAsset {
  name?: string;
  browser_download_url?: string;
}

interface RawGitHubRelease {
  draft?: boolean;
  tag_name?: string;
  name?: string;
  published_at?: string;
  body?: string;
  html_url?: string;
  assets?: RawGitHubAsset[];
}

export interface LiveGitHubData {
  starsCount: number | null;
  releases: ReleaseItem[];
  isRefreshing: boolean;
  refreshNow: () => Promise<void>;
}

export function useLiveGitHubData(
  initialStars: number | null,
  initialReleases: ReleaseItem[],
  repo: string
): LiveGitHubData {
  const [starsCount, setStarsCount] = useState<number | null>(() => {
    if (typeof window === 'undefined') return initialStars;
    const cached = readCache(repo);
    return cached?.starsCount ?? initialStars;
  });

  const [releases, setReleases] = useState<ReleaseItem[]>(() => {
    if (typeof window === 'undefined') return initialReleases;
    const cached = readCache(repo);
    if (cached && cached.releases.length > 0) return cached.releases;
    return initialReleases;
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetchLive = useCallback(async () => {
    if (!repo) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsRefreshing(true);
    try {
      const [repoData, releasesData] = await Promise.all([
        fetchJsonWithTimeout<RawGitHubRepo>(
          `https://api.github.com/repos/${repo}`,
          controller.signal
        ),
        fetchJsonWithTimeout<RawGitHubRelease[]>(
          `https://api.github.com/repos/${repo}/releases?per_page=30`,
          controller.signal
        ),
      ]);

      if (controller.signal.aborted) return;

      const nextStars =
        typeof repoData?.stargazers_count === 'number' ? repoData.stargazers_count : null;

      const nextReleases: ReleaseItem[] = Array.isArray(releasesData)
        ? releasesData
            .filter((r) => r && !r.draft)
            .map((r) => {
              const zipAsset = Array.isArray(r.assets)
                ? r.assets.find((a) => a && typeof a.name === 'string' && a.name.endsWith('.zip'))
                : null;
              return {
                tagName: r.tag_name ?? '',
                name: r.name || r.tag_name || '',
                publishedAt: r.published_at ?? '',
                body: r.body ?? '',
                htmlUrl: r.html_url ?? '',
                zipUrl: zipAsset?.browser_download_url ?? '',
              };
            })
        : [];

      const resolvedStars = nextStars ?? starsCount ?? initialStars;
      const resolvedReleases = nextReleases.length > 0 ? nextReleases : releases;

      if (nextStars !== null) setStarsCount(nextStars);
      if (nextReleases.length > 0) setReleases(nextReleases);

      if (nextStars !== null || nextReleases.length > 0) {
        writeCache(repo, {
          fetchedAt: Date.now(),
          starsCount: resolvedStars,
          releases: resolvedReleases,
        });
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsRefreshing(false);
      }
    }
  }, [initialStars, releases, repo, starsCount]);

  useEffect(() => {
    const cached = readCache(repo);
    const isFresh = cached !== null && Date.now() - cached.fetchedAt < CACHE_TTL_MS;
    const needsData = starsCount === null || releases.length === 0;

    if (!isFresh || needsData) {
      void fetchLive();
    }

    const interval = window.setInterval(() => {
      void fetchLive();
    }, CACHE_TTL_MS);

    return () => {
      window.clearInterval(interval);
      abortRef.current?.abort();
    };
    // Only run on repo mount/change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [repo]);

  return {
    starsCount,
    releases,
    isRefreshing,
    refreshNow: fetchLive,
  };
}
