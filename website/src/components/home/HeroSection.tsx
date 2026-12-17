import { motion } from 'framer-motion';
import { Download } from 'lucide-react';
import { HERO_CONTAINER_VARIANTS, HERO_ITEM_VARIANTS } from '../../lib/motion';
import type { SiteData } from '../../types/site';
import { CopyPill } from '../ui/CopyPill';
import { MacMenuBarDemo } from './MacMenuBarDemo';

export interface HeroSectionProps {
  siteData: SiteData;
  starsCount: number | null;
  onOpenInstall: () => void;
}

const HOMEBREW_COMMAND = 'brew install --cask saroj-shahi/tap/vibecheck';


export function HeroSection({ siteData, onOpenInstall }: HeroSectionProps) {
  const { minMacOS, version } = siteData.meta;

  return (
    <section
      aria-labelledby="hero-headline"
      className="relative px-4 sm:px-6 pt-16 sm:pt-24 lg:pt-28 pb-16 sm:pb-20"
    >
      <motion.div
        variants={HERO_CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-5xl"
      >
        <motion.h1
          id="hero-headline"
          variants={HERO_ITEM_VARIANTS}
          className="text-center text-[2.5rem] sm:text-6xl lg:text-[4.25rem] font-medium headline-tight leading-[1.05] text-[var(--text-primary)] text-balance"
        >
          Mac health in one ring
        </motion.h1>

        <motion.p
          variants={HERO_ITEM_VARIANTS}
          className="mt-6 mx-auto max-w-2xl text-center text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] text-pretty"
        >
          Is your Mac vibing or cooked? One monochrome ring sits quietly in your menu bar.
          Click it for a plain-English verdict, live modules and one-click fixes.
        </motion.p>

        <motion.div
          variants={HERO_ITEM_VARIANTS}
          className="mt-8 flex flex-col items-center gap-4"
        >
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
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
              className="h-12 max-w-full sm:max-w-[392px]"
            />
          </div>

          <p className="text-[13px] text-[var(--text-tertiary)] text-center text-balance">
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

        {/* Interactive macOS Menu Bar + Liquid Glass Deck Centerpiece */}
        <motion.div variants={HERO_ITEM_VARIANTS} className="mt-12 sm:mt-16">
          <MacMenuBarDemo />
        </motion.div>
      </motion.div>
    </section>
  );
}

export default HeroSection;
