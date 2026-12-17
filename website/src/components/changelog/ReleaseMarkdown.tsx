import type { ReactNode } from 'react';
import { CodeBlock } from '../guide/CodeBlock';

export interface ReleaseMarkdownProps {
  markdown: string;
  repo?: string;
}

const INLINE_TOKEN_REGEX =
  /(\[[^\]]+\]\((?:https:\/\/[^)\s]+|#[a-zA-Z0-9-]+)\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|https:\/\/[^\s<>)\]]+)/g;

function renderInline(raw: string, repo: string): ReactNode[] {
  const parts = String(raw ?? '').split(INLINE_TOKEN_REGEX);
  const nodes: ReactNode[] = [];

  parts.forEach((part, idx) => {
    if (!part) return;

    // Markdown link: [label](target)
    if (part.startsWith('[') && part.endsWith(')')) {
      const match = /^\[([^\]]+)\]\((https:\/\/[^)\s]+|#[a-zA-Z0-9-]+)\)$/.exec(
        part
      );
      if (match) {
        const [, label, target] = match;
        const href =
          target === '#privacy'
            ? `https://github.com/${repo}/blob/main/PRIVACY.md`
            : target;
        const isExternal = href.startsWith('https://');
        nodes.push(
          <a
            key={idx}
            href={href}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            className="text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors break-words"
          >
            {label}
          </a>
        );
        return;
      }
    }

    // Bare HTTPS URL
    if (part.startsWith('https://')) {
      const cleaned = part.replace(/[.,;:!?]+$/, '');
      const trailing = part.slice(cleaned.length);
      nodes.push(
        <span key={idx}>
          <a
            href={cleaned}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors break-all"
          >
            {cleaned.replace(/^https:\/\//, '')}
          </a>
          {trailing}
        </span>
      );
      return;
    }

    // Inline code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      nodes.push(
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-[var(--surface-code)] border border-[var(--hairline)] font-mono text-[0.86em] text-[var(--text-primary)] [overflow-wrap:anywhere]"
        >
          {part.slice(1, -1)}
        </code>
      );
      return;
    }

    // Bold: **text**
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      nodes.push(
        <strong key={idx} className="font-semibold text-[var(--text-primary)]">
          {renderInline(part.slice(2, -2), repo)}
        </strong>
      );
      return;
    }

    // Italic: *text*
    if (part.startsWith('*') && part.endsWith('*') && part.length >= 2) {
      nodes.push(
        <em key={idx} className="italic text-[var(--text-primary)]/90">
          {part.slice(1, -1)}
        </em>
      );
      return;
    }

    nodes.push(part);
  });

  return nodes;
}

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'code'; lang: string; code: string }
  | { type: 'hr' };

function parseMarkdownBlocks(markdown: string): Block[] {
  const text = String(markdown ?? '').trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const blocks: Block[] = [];

  let i = 0;
  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // consume closing ```
      blocks.push({
        type: 'code',
        lang: lang || 'Code',
        code: codeLines.join('\n'),
      });
      continue;
    }

    // Horizontal rule
    if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    // Heading (# .. ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2].trim(),
      });
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith('```') ||
        next.startsWith('#') ||
        next.startsWith('>') ||
        /^[-*+]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^(?:---+|\*\*\*+|___+)$/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

/**
 * Safe pure-React Markdown renderer for GitHub Release notes.
 * Never uses dangerouslySetInnerHTML.
 */
export function ReleaseMarkdown({
  markdown,
  repo = 'saroj-shahi/vibecheck',
}: ReleaseMarkdownProps) {
  const blocks = parseMarkdownBlocks(markdown);

  if (blocks.length === 0) {
    return (
      <p className="text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
        Release notes are published on GitHub Releases.
      </p>
    );
  }

  return (
    <div className="space-y-3.5 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'heading': {
            if (block.level <= 2) {
              return (
                <h3
                  key={idx}
                  className="pt-2 text-base sm:text-[17px] font-semibold headline-tight text-[var(--text-primary)]"
                >
                  {renderInline(block.text, repo)}
                </h3>
              );
            }
            return (
              <h4
                key={idx}
                className="pt-1.5 text-sm font-semibold uppercase tracking-[0.06em] text-[var(--text-primary)]"
              >
                {renderInline(block.text, repo)}
              </h4>
            );
          }

          case 'ul':
            return (
              <ul key={idx} className="space-y-2 pl-0 list-none">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] mt-[9px] shrink-0"
                    />
                    <span className="min-w-0 flex-1">
                      {renderInline(item, repo)}
                    </span>
                  </li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol key={idx} className="space-y-2 pl-0 list-none">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="text-xs font-mono font-semibold text-[var(--accent-primary)] tabular-nums mt-0.5 shrink-0 min-w-[1.25rem]"
                    >
                      {itemIdx + 1}.
                    </span>
                    <span className="min-w-0 flex-1">
                      {renderInline(item, repo)}
                    </span>
                  </li>
                ))}
              </ol>
            );

          case 'blockquote':
            return (
              <blockquote
                key={idx}
                className="m-0 pl-4 py-1.5 border-l-2 border-[var(--accent-primary)]/50 bg-[var(--bg-subtle)] rounded-r-xl text-[13.5px] text-[var(--text-secondary)]"
              >
                {block.lines.map((line, lIdx) => (
                  <p key={lIdx} className="m-0">
                    {renderInline(line, repo)}
                  </p>
                ))}
              </blockquote>
            );

          case 'code':
            return (
              <CodeBlock key={idx} code={block.code} label={block.lang} />
            );

          case 'hr':
            return (
              <hr
                key={idx}
                className="border-0 border-t border-[var(--hairline)] my-4"
              />
            );

          case 'paragraph':
            return (
              <p key={idx} className="m-0">
                {renderInline(block.text, repo)}
              </p>
            );
        }
      })}
    </div>
  );
}

export default ReleaseMarkdown;
