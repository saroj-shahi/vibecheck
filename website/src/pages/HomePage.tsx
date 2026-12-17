import { BentoGrid } from '../components/home/BentoGrid';
import { FaqSection } from '../components/home/FaqSection';
import { HeroSection } from '../components/home/HeroSection';
import { MenuBarFoldSection } from '../components/home/MenuBarFoldSection';
import { StressTestSection } from '../components/home/StressTestSection';
import { TrustStrip } from '../components/home/TrustStrip';
import type { SiteData } from '../types/site';

export interface HomePageProps {
  siteData: SiteData;
  starsCount: number | null;
  onOpenInstall: () => void;
}

export function HomePage({ siteData, starsCount, onOpenInstall }: HomePageProps) {
  return (
    <div className="relative">
      <HeroSection
        siteData={siteData}
        starsCount={starsCount}
        onOpenInstall={onOpenInstall}
      />

      <MenuBarFoldSection />

      <StressTestSection />

      <BentoGrid siteData={siteData} />

      <TrustStrip siteData={siteData} />

      <FaqSection faqs={siteData.faqs} repo={siteData.meta.repo} />
    </div>
  );
}

export default HomePage;
