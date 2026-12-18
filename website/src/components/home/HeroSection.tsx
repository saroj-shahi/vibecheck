import { motion } from 'framer-motion';
import { ArrowUpRight, Download } from 'lucide-react';
import { useCallback, useState } from 'react';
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

  // One state drives both the floating Mood Dial and the menu bar deck inside the centerpiece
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

  const metaFacts = [
    `v${version}`,
    `macOS ${minMacOS}+`,
    '~13 MB RAM',
    '11 modules & 5 AI CLIs',
    'Free & GPL-3.0',
  ];

  return (
    <section
      aria-labelledby="hero-headline"
      data-vibe={vibe}
      className="relative overflow-x-clip px-4 sm:px-6 pt-10 sm:pt-14 lg:pt-16 pb-16 sm:pb-24"
    >
      {/* Full-bleed Raycast-inspired volumetric light beams & fluted glass refraction */}
      <span
        aria-hidden="true"
        className="raycast-hero-bg pointer-events-none absolute left-1/2 -translate-x-1/2 w-screen -top-[220px] -bottom-[140px] -z-10"
      >
        <span className="raycast-beam raycast-beam--vibing" />
        <span className="raycast-beam raycast-beam--mid" />
        <span className="raycast-beam raycast-beam--cooked" />
        <span className="raycast-flutes absolute inset-0" />
      </span>

      <motion.div
        variants={HERO_CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        className="mx-auto max-w-6xl"
      >
        {/* Centered Editorial Header */}
        <div className="mx-auto max-w-3xl text-center">
          <motion.div variants={HERO_ITEM_VARIANTS} className="flex justify-center">
            <a
              href="/changelog"
              className="group inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-elevated)]/75 backdrop-blur-md hover:border-[var(--accent-primary)]/50 transition-colors"
            >
              <img
                src="/assets/icon-128.png"
                alt=""
                width={18}
                height={18}
                className="w-[18px] h-[18px] rounded-[5px] shrink-0"
              />
              <span className="text-[12.5px] font-medium text-[var(--text-primary)] tabular-nums">
                VibeCheck v{version}
              </span>
              <span className="text-[var(--text-tertiary)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[12.5px] text-[var(--text-secondary)]">
                Native for macOS {minMacOS}+
              </span>
              <ArrowUpRight
                className="w-3.5 h-3.5 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
                aria-hidden="true"
              />
            </a>
          </motion.div>

          <motion.h1
            id="hero-headline"
            variants={HERO_ITEM_VARIANTS}
            className="mt-5 text-[2.75rem] sm:text-6xl lg:text-[4.65rem] font-semibold tracking-[-0.035em] leading-[1.02] text-balance"
          >
            <span className="text-hero-metallic">Mac health in </span>
            <span className="text-brand-gradient">one ring</span>
          </motion.h1>

          <motion.p
            variants={HERO_ITEM_VARIANTS}
            className="mt-5 max-w-[38rem] mx-auto text-base sm:text-[18px] leading-relaxed text-[var(--text-secondary)] text-pretty"
          >
            Is your Mac vibing or cooked? One monochrome ring sits quietly in your menu bar —
            click it for a plain-English verdict, 11 live modules, and one-click fixes.
          </motion.p>

          <motion.div variants={HERO_ITEM_VARIANTS} className="mt-7">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenInstall}
                className="btn-primary-mint inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full text-[15px] font-medium cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Download for macOS</span>
              </button>

              <CopyPill
                command={HOMEBREW_COMMAND}
                className="h-12 min-w-0 max-w-full sm:max-w-[468px]"
              />
            </div>

            <p className="mt-4 flex flex-wrap items-center justify-center gap-x-3.5 sm:gap-x-2.5 gap-y-1 text-[12.5px] text-[var(--text-tertiary)]">
              {metaFacts.map((fact, idx) => (
                <span key={fact} className="inline-flex items-center gap-2.5">
                  {idx > 0 ? (
                    <span className="hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                  ) : null}
                  <span>{fact}</span>
                </span>
              ))}
            </p>
          </motion.div>
        </div>

        {/* Single Unified Edge-Lit macOS Centerpiece */}
        <motion.div variants={HERO_ITEM_VARIANTS} className="mt-10 sm:mt-12 mx-auto max-w-6xl">
          <MacMenuBarDemo
            state={vibe}
            onStateChange={handleDemoChange}
            hideStateSwitcher
            leftSlot={<HeroRing state={vibe} onStateChange={handleRingChange} storyActive={storyActive} />}
          />
        </motion.div>
      </motion.div>
    </section>
  );
}

export default HeroSection;
