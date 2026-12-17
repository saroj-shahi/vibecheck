import { useCallback, useEffect, useState } from 'react';
import { InstallModal } from './components/home/InstallModal';
import type { AppRoute } from './components/layout/Navbar';
import { PageShell } from './components/layout/PageShell';
import { ThemeProvider } from './context/ThemeContext';
import rawSiteData from './generated/site-data.json';
import { useLiveGitHubData } from './lib/github';
import { ChangelogPage } from './pages/ChangelogPage';
import { GuidePage } from './pages/GuidePage';
import { HomePage } from './pages/HomePage';
import type { SiteData } from './types/site';

const initialSiteData = rawSiteData as SiteData;

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/guide' || clean.startsWith('/guide/')) return '/guide';
  if (clean === '/changelog' || clean.startsWith('/changelog/')) return '/changelog';
  return '/';
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  '/': 'VibeCheck — Mac health in one ring',
  '/guide': 'Guide — VibeCheck Documentation',
  '/changelog': 'Changelog — VibeCheck Releases',
};

function scrollToHash(hash: string) {
  const id = hash.replace(/^#/, '');
  if (!id) return;
  const attemptScroll = (tries = 0) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (tries < 12) {
      window.setTimeout(() => attemptScroll(tries + 1), 60);
    }
  };
  window.requestAnimationFrame(() => attemptScroll(0));
}

function AppContent() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/'
  );
  const [installOpen, setInstallOpen] = useState(false);

  const { starsCount, releases, isRefreshing } = useLiveGitHubData(
    initialSiteData.starsCount,
    initialSiteData.releases,
    initialSiteData.meta.repo
  );

  const liveSiteData: SiteData = {
    ...initialSiteData,
    starsCount,
    releases,
  };

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  const navigate = useCallback((href: string) => {
    if (typeof window === 'undefined') return;
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) {
      window.open(url.toString(), '_blank', 'noopener,noreferrer');
      return;
    }

    const nextRoute = normalizeRoute(url.pathname);
    const nextUrl = `${nextRoute}${url.search}${url.hash}`;
    const currentUrl = `${normalizeRoute(window.location.pathname)}${window.location.search}${window.location.hash}`;

    if (nextUrl !== currentUrl) {
      window.history.pushState({ route: nextRoute }, '', nextUrl);
    }

    setRoute(nextRoute);

    if (url.hash) {
      scrollToHash(url.hash);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const nextRoute = normalizeRoute(window.location.pathname);
      setRoute(nextRoute);
      if (window.location.hash) {
        scrollToHash(window.location.hash);
      } else {
        window.scrollTo({ top: 0 });
      }
    };

    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      if (anchor.hasAttribute('download')) return;

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return;

      const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
      if (cleanPath === '/' || cleanPath === '/guide' || cleanPath === '/changelog') {
        event.preventDefault();
        navigate(`${cleanPath}${url.search}${url.hash}`);
      }
    };

    window.addEventListener('popstate', onPopState);
    document.addEventListener('click', onDocumentClick);

    if (window.location.hash) {
      scrollToHash(window.location.hash);
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('click', onDocumentClick);
    };
  }, [navigate]);

  return (
    <PageShell
      activeRoute={route}
      onNavigate={navigate}
      siteData={liveSiteData}
      starsCount={starsCount}
      onOpenInstall={() => setInstallOpen(true)}
    >
      {route === '/' ? (
        <HomePage
          siteData={liveSiteData}
          starsCount={starsCount}
          onOpenInstall={() => setInstallOpen(true)}
        />
      ) : null}

      {route === '/guide' ? <GuidePage siteData={liveSiteData} /> : null}

      {route === '/changelog' ? (
        <ChangelogPage
          siteData={liveSiteData}
          releases={releases}
          isRefreshing={isRefreshing}
        />
      ) : null}

      <InstallModal
        isOpen={installOpen}
        onClose={() => setInstallOpen(false)}
        siteData={liveSiteData}
      />
    </PageShell>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
