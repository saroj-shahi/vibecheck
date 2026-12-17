import { motion } from 'framer-motion';
import { useCallback, useState } from 'react';
import { Download } from 'lucide-react';
import { HERO_CONTAINER_VARIANTS, HERO_ITEM_VARIANTS } from '../../lib/motion';
import type { SiteData } from '../../types/site';
import type { RingState } from '../ui/BigRing';
import { CopyPill } from '../ui/CopyPill';
import { HeroRing } from './HeroRing';
import { MacMenuBarDemo } from './MacMenuBarDemo';

export interface HeroSectionProps {
  siteData: SiteData;
  starsCount: number | null;
  onOpenInstall: () => void;
}

const HOMEBREW_COMMAND = 'brew install --cask saroj-shahi/tap/vibecheck';


export function HeroSection({ siteData, onOpenInstall }: HeroSectionProps) {
  const { minMacOS, version } = siteData.meta;

  // One state drives both the hero ring and the menu bar demo below it
  const [vibe, setVibe] = useState<RingState>('vibing');
  const [storyActive, setStoryActive] = useState(true);
  const handleRingChange = useCallback((next: RingState, source: 'story' | 'user') => {
    setVibe(next);
    if (source === 'user') setStoryActive(false);
  }, []);
  const handleDemoChange = useCallback((next: RingState) => {
    setVibe(next);
    setStoryActive(false);
  }, []);

  return (
    <section
      aria-labelledby="hero-headline"
      className="relative px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-20 pb-16 sm:pb-20"
    >
      <motion.div
        variants={HERO_CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-5xl"
      >
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Atmosphere behind the hero only, full bleed, reaching up behind the nav */}
          <span
            aria-hidden="true"
            className="hero-atmosphere pointer-events-none absolute left-1/2 -translate-x-1/2 w-screen -top-[200px] -bottom-[120px] -z-10"
          />

          {/* Left: the promise and the actions */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <motion.h1
              id="hero-headline"
              variants={HERO_ITEM_VARIANTS}
              className="text-[2.5rem] sm:text-6xl lg:text-[4.25rem] font-medium headline-tight leading-[1.04] text-[var(--text-primary)] text-balance"
            >
              Mac health in one ring
            </motion.h1>

            <motion.p
              variants={HERO_ITEM_VARIANTS}
              className="mt-6 max-w-xl mx-auto lg:mx-0 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] text-pretty"
            >
              Is your Mac vibing or cooked? One monochrome ring sits quietly in your menu bar.
              Click it for a plain-English verdict, live modules and one-click fixes.
            </motion.p>

            <motion.div variants={HERO_ITEM_VARIANTS} className="mt-8">
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={onOpenInstall}
                  className="btn-primary-mint inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full text-[15px] font-medium cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Download for macOS</span>
                </button>

                <CopyPill
                  command={HOMEBREW_COMMAND}
                  className="h-12 max-w-full sm:max-w-[392px] lg:max-w-[320px]"
                />
              </div>

              <p className="mt-4 max-w-xl mx-auto lg:mx-0 text-[13px] text-[var(--text-tertiary)] text-pretty">
                Free and open source under GPL-3.0. Universal for Apple Silicon and Intel,
                macOS {minMacOS} or later.{' '}
                <a
                  href="/changelog"
                  className="text-[var(--text-secondary)] underline decoration-[var(--hairline-strong)] underline-offset-4 hover:text-[var(--text-primary)] transition-colors"
                >
                  What&rsquo;s new in v{version}
                </a>
              </p>
            </motion.div>
          </div>

          {/* Right: the live ring */}
          <motion.div variants={HERO_ITEM_VARIANTS} className="lg:col-span-5">
            <HeroRing state={vibe} onStateChange={handleRingChange} storyActive={storyActive} />
          </motion.div>
        </div>

        {/* Interactive macOS Menu Bar + Liquid Glass Deck Centerpiece */}
        <motion.div variants={HERO_ITEM_VARIANTS} className="mt-12 sm:mt-16">
          <MacMenuBarDemo state={vibe} onStateChange={handleDemoChange} hideStateSwitcher />
        </motion.div>
      </motion.div>
    </section>
  );
}

export default HeroSection;
