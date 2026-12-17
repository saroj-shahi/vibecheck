import { motion } from 'framer-motion';
import { Code2, Cpu, Laptop, Scale, ShieldCheck } from 'lucide-react';
import { EASE_ENTER, VIEWPORT_ONCE } from '../../lib/motion';
import type { SiteData } from '../../types/site';
import { GlassSurface } from '../ui/GlassSurface';

export interface TrustStripProps {
  siteData: SiteData;
}

export function TrustStrip({ siteData }: TrustStripProps) {
  const minMacOS = siteData.meta.minMacOS || '14';

  const metrics = [
    {
      id: 'footprint',
      value: '< 15 MB',
      label: 'RAM footprint',
      detail: 'Minimal ring mode',
      icon: Cpu,
    },
    {
      id: 'privacy',
      value: '100%',
      label: 'Local and private',
      detail: 'No cloud, no telemetry',
      icon: ShieldCheck,
    },
    {
      id: 'license',
      value: 'GPL-3.0',
      label: 'Open source',
      detail: 'Free and auditable',
      icon: Scale,
    },
    {
      id: 'native',
      value: 'Native',
      label: 'SwiftUI + AppKit',
      detail: 'No Electron',
      icon: Code2,
    },
    {
      id: 'macos',
      value: `macOS ${minMacOS}+`,
      label: 'Apple Silicon and Intel',
      detail: 'Universal binary',
      icon: Laptop,
    },
  ];

  return (
    <section
      aria-label="Performance and open-source guarantees"
      className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 sm:pt-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={EASE_ENTER}
      >
        <GlassSurface variant="panel" className="overflow-hidden">
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 lg:divide-x divide-[var(--hairline)]">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.id}
                  className="px-5 py-6 sm:px-6 flex flex-col justify-between gap-3"
                >
                  <div className="inline-flex items-center gap-2 text-[var(--text-tertiary)]">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <dt className="text-xs font-medium text-[var(--text-secondary)]">
                      {metric.label}
                    </dt>
                  </div>
                  <dd className="m-0 space-y-1">
                    <div className="headline-tight text-2xl sm:text-[26px] font-medium text-[var(--text-primary)] tabular-nums">
                      {metric.value}
                    </div>
                    <p className="text-xs text-[var(--text-tertiary)] leading-snug">
                      {metric.detail}
                    </p>
                  </dd>
                </div>
              );
            })}
          </dl>
        </GlassSurface>
      </motion.div>
    </section>
  );
}

export default TrustStrip;
