import { motion } from 'framer-motion';
import { Download, Star } from 'lucide-react';
import { HERO_CONTAINER_VARIANTS, HERO_ITEM_VARIANTS } from '../../lib/motion';
import type { SiteData } from '../../types/site';
import { CopyPill } from '../ui/CopyPill';
import { GlassSurface } from '../ui/GlassSurface';
import { MacMenuBarDemo } from './MacMenuBarDemo';

export interface HeroSectionProps {
  siteData: SiteData;
  starsCount: number | null;
  onOpenInstall: () => void;
}

const HOMEBREW_COMMAND = 'brew install --cask saroj-shahi/tap/vibecheck';

function formatStars(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return count.toLocaleString();
}

export function HeroSection({ siteData, starsCount, onOpenInstall }: HeroSectionProps) {
  const { minMacOS, version, repo } = siteData.meta;

  return (
    <section
      aria-labelledby="hero-headline"
      className="relative px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-20 pb-16 sm:pb-24"
    >
      <motion.div
        variants={HERO_CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-5xl"
      >
        {/* Eyebrow Pill + Live Version Pill */}
        <motion.div
          variants={HERO_ITEM_VARIANTS}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          <GlassSurface
            variant="pill"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
          >
            <span
              className="w-2 h-2 rounded-full bg-[var(--accent-primary)] shrink-0"
              aria-hidden="true"
            />
            <span>Open Source · macOS {minMacOS}+ · Native Swift</span>
          </GlassSurface>

          <a
            href="/changelog"
            className="liquid-glass liquid-glass--pill liquid-glass-interactive inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium text-[var(--accent-primary)] tabular-nums"
            aria-label={`View VibeCheck v${version} release notes`}
          >
            <span>v{version}</span>
          </a>
        </motion.div>

        {/* Flagship Headline */}
        <motion.h1
          id="hero-headline"
          variants={HERO_ITEM_VARIANTS}
          className="mt-7 text-center text-[2.5rem] sm:text-6xl lg:text-[4.25rem] font-bold headline-tight leading-[1.05] text-[var(--text-primary)] text-balance"
        >
          Mac health in <span className="brand-gradient-text">one ring.</span>
        </motion.h1>

        {/* Concise 2-Line Value Proposition */}
        <motion.p
          variants={HERO_ITEM_VARIANTS}
          className="mt-5 mx-auto max-w-2xl text-center text-base sm:text-lg leading-relaxed text-[var(--text-secondary)] text-pretty"
        >
          Is your Mac vibing or cooked? One monochrome ring sits quietly in your menu
          bar—click for a plain-English verdict, live modules, and one-click fixes.
        </motion.p>

        {/* Dual CTAs + GitHub Star Link */}
        <motion.div
          variants={HERO_ITEM_VARIANTS}
          className="mt-8 flex flex-col items-center gap-3.5"
        >
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={onOpenInstall}
              className="btn-primary-mint inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm sm:text-[15px] font-semibold cursor-pointer active:scale-[0.96]"
            >
              <Download className="w-4 h-4 stroke-[2.25] shrink-0" aria-hidden="true" />
              <span>Download for macOS</span>
            </button>

            <CopyPill
              command={HOMEBREW_COMMAND}
              className="max-w-full sm:max-w-[390px]"
            />

            <GlassSurface
              as="a"
              variant="pill"
              interactive
              href={`https://github.com/${repo}`}
              target="_blank"
              rel="noreferrer"
              aria-label={
                starsCount !== null
                  ? `Star VibeCheck on GitHub (${starsCount} stars)`
                  : 'Star VibeCheck on GitHub'
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-[var(--text-primary)] tabular-nums"
            >
              <Star
                className="w-3.5 h-3.5 text-[var(--accent-mid)] shrink-0"
                aria-hidden="true"
              />
              <span>Star on GitHub</span>
              {starsCount !== null ? (
                <span className="pl-1.5 border-l border-[var(--hairline)] text-[var(--text-secondary)] font-mono text-xs">
                  {formatStars(starsCount)}
                </span>
              ) : null}
            </GlassSurface>
          </div>

          <p className="text-xs text-[var(--text-tertiary)] text-center">
            Apple Silicon &amp; Intel · Universal · GPL-3.0 · Zero telemetry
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
