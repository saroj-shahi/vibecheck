import type { ReactNode } from 'react';

export interface InlineMarkdownProps {
  text: string;
  repo?: string;
}

const TOKEN_REGEX =
  /(\[[^\]]+\]\((?:https:\/\/[^)\s]+|#[a-zA-Z0-9-]+)\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*)/g;

/**
 * Renders a safe subset of inline Markdown (links, bold, italic, inline code)
 * purely as React elements with zero dangerouslySetInnerHTML.
 */
export function InlineMarkdown({
  text,
  repo = 'saroj-shahi/vibecheck',
}: InlineMarkdownProps) {
  const parts = String(text ?? '').split(TOKEN_REGEX);
  const nodes: ReactNode[] = [];

  parts.forEach((part, idx) => {
    if (!part) return;

    // Markdown link: [label](url)
    if (part.startsWith('[') && part.endsWith(')')) {
      const match = /^\[([^\]]+)\]\((https:\/\/[^)\s]+|#[a-zA-Z0-9-]+)\)$/.exec(
        part
      );
      if (match) {
        const [, label, target] = match;
        if (target === '#privacy') {
          nodes.push(
            <a
              key={idx}
              href={`https://github.com/${repo}/blob/main/PRIVACY.md`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors"
            >
              {label}
            </a>
          );
          return;
        }
        if (target.startsWith('https://')) {
          nodes.push(
            <a
              key={idx}
              href={target}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors"
            >
              {label}
            </a>
          );
          return;
        }
        nodes.push(
          <a
            key={idx}
            href={target}
            className="text-[var(--accent-primary)] underline decoration-[var(--accent-primary)]/40 underline-offset-4 hover:decoration-[var(--accent-primary)] transition-colors"
          >
            {label}
          </a>
        );
        return;
      }
    }

    // Inline code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      nodes.push(
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-[var(--surface-code)] border border-[var(--hairline)] font-mono text-[0.875em] text-[var(--text-primary)] [overflow-wrap:anywhere]"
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
          <InlineMarkdown text={part.slice(2, -2)} repo={repo} />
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

  return <>{nodes}</>;
}

export default InlineMarkdown;
