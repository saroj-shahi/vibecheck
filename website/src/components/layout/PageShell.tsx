import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';
import type { SiteData } from '../../types/site';
import { AmbientBackdrop } from './AmbientBackdrop';
import { Footer } from './Footer';
import { Navbar, type AppRoute } from './Navbar';

export interface PageShellProps {
  activeRoute: AppRoute;
  onNavigate: (href: string) => void;
  siteData: SiteData;
  starsCount: number | null;
  onOpenInstall: () => void;
  children: ReactNode;
}

export function PageShell({
  activeRoute,
  onNavigate,
  siteData,
  starsCount,
  onOpenInstall,
  children,
}: PageShellProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh flex flex-col">
        <AmbientBackdrop />
        <Navbar
          activeRoute={activeRoute}
          onNavigate={onNavigate}
          starsCount={starsCount}
          repo={siteData.meta.repo}
          onOpenInstall={onOpenInstall}
        />
        <main className="relative z-10 flex-1">{children}</main>
        <Footer
          siteData={siteData}
          onOpenInstall={onOpenInstall}
          onNavigate={onNavigate}
        />
      </div>
    </MotionConfig>
  );
}

export default PageShell;
