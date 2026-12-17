import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, HelpCircle } from 'lucide-react';
import { Fragment, type ReactNode, useState } from 'react';
import { APPLE_SPRING, VIEWPORT_ONCE } from '../../lib/motion';
import type { FaqItem } from '../../types/site';
import { CopyPill } from '../ui/CopyPill';
import { GlassSurface } from '../ui/GlassSurface';

export interface FaqSectionProps {
  faqs: FaqItem[];
  repo: string;
}

/**
 * Safely renders inline markdown tokens (**bold**, `code`, [label](href))
 * into React elements without ever using dangerouslySetInnerHTML.
 */
function renderInlineMarkdown(text: string, repo: string): ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-[var(--surface-code)] border border-[var(--hairline)] font-mono text-[0.88em] text-[var(--text-primary)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (linkMatch) {
      const [, label, rawHref] = linkMatch;
      const trimmedHref = rawHref.trim();
      let safeHref = '';

      if (trimmedHref === '#privacy') {
        safeHref = `https://github.com/${repo}/blob/main/PRIVACY.md`;
      } else if (/^https?:\/\//i.test(trimmedHref)) {
        safeHref = trimmedHref;
      } else if (trimmedHref.startsWith('#')) {
        safeHref = `https://github.com/${repo}${trimmedHref}`;
      }

      if (safeHref) {
        return (
          <a
            key={idx}
            href={safeHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 font-medium text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors"
          >
            <span>{label}</span>
            <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        );
      }
      return <Fragment key={idx}>{label}</Fragment>;
    }

    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function renderFaqAnswer(answer: string, repo: string): ReactNode {
  const blocks = answer.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('```') && trimmed.endsWith('```')) {
          const lines = trimmed.slice(3, -3).split(/\r?\n/);
          const firstLine = lines[0]?.trim() ?? '';
          const hasLang = /^[a-z0-9_-]+$/i.test(firstLine);
          const code = (hasLang ? lines.slice(1) : lines).join('\n').trim();

          return (
            <div key={idx} className="pt-0.5">
              <CopyPill command={code} compact className="w-full sm:w-auto" />
            </div>
          );
        }

        const paragraphs = trimmed.split(/\n{2,}/);
        return paragraphs.map((paragraph, pIdx) => (
          <p key={`${idx}-${pIdx}`} className="[text-wrap:pretty]">
            {renderInlineMarkdown(paragraph.replace(/\s*\n\s*/g, ' '), repo)}
          </p>
        ));
      })}
    </div>
  );
}

export function FaqSection({ faqs, repo }: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (!faqs || faqs.length === 0) return null;

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="mx-auto max-w-4xl px-4 sm:px-6 pt-20 sm:pt-28 scroll-mt-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={APPLE_SPRING}
        className="text-center max-w-xl mx-auto mb-10 sm:mb-12 space-y-3"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--glass-bg-pill)] border border-[var(--hairline)] text-[var(--text-secondary)]">
          <HelpCircle className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>Frequently Asked</span>
        </div>
        <h2
          id="faq-heading"
          className="headline-tight text-3xl sm:text-4xl font-bold text-[var(--text-primary)] [text-wrap:balance]"
        >
          Straight answers.
        </h2>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] [text-wrap:pretty]">
          Auto-synced from VibeCheck&rsquo;s README. Still curious?{' '}
          <a
            href={`https://github.com/${repo}/issues`}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[var(--text-primary)] underline decoration-[var(--hairline)] underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors"
          >
            Ask on GitHub
          </a>
          .
        </p>
      </motion.div>

      <GlassSurface variant="panel" className="divide-y divide-[var(--hairline)] overflow-hidden">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          const buttonId = `faq-trigger-${idx}`;
          const panelId = `faq-panel-${idx}`;

          return (
            <div key={faq.question}>
              <h3 className="m-0">
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 sm:px-7 sm:py-5 text-left cursor-pointer hover:bg-[var(--bg-subtle)] transition-colors"
                >
                  <span className="text-sm sm:text-base font-semibold text-[var(--text-primary)] leading-snug">
                    {faq.question}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={APPLE_SPRING}
                    className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--surface-code)] border border-[var(--hairline)] text-[var(--text-secondary)] shrink-0"
                    aria-hidden="true"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.span>
                </button>
              </h3>

              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={APPLE_SPRING}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5 sm:px-7 sm:pb-6 pt-0.5">
                      {renderFaqAnswer(faq.answer, repo)}
                    </div>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </GlassSurface>
    </section>
  );
}

export default FaqSection;
