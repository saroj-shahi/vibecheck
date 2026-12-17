import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Terminal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SNAPPY_SPRING } from '../../lib/motion';

export interface CopyPillProps {
  command: string;
  label?: string;
  className?: string;
  compact?: boolean;
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

export function CopyPill({ command, label, className = '', compact = false }: CopyPillProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    const ok = await copyText(command);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1800);
  }, [command]);

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? 'Copied command to clipboard' : `Copy command: ${command}`}
      className={[
        'liquid-glass liquid-glass--pill liquid-glass-interactive group inline-flex items-center gap-2.5 text-left cursor-pointer max-w-full',
        compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-[13px]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)] shrink-0">
        <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
        {label ? <span className="font-sans font-medium text-[var(--text-secondary)]">{label}</span> : null}
      </span>

      <code className="font-mono text-[var(--text-primary)] truncate select-all">
        {command}
      </code>

      <span className="ml-auto pl-1.5 inline-flex items-center justify-center shrink-0 min-w-[20px] h-5 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.span
              key="copied"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={SNAPPY_SPRING}
              className="inline-flex items-center gap-1 text-[var(--accent-primary)] font-sans text-xs font-medium"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
              {!compact ? <span>Copied</span> : null}
            </motion.span>
          ) : (
            <motion.span
              key="copy"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={SNAPPY_SPRING}
              className="inline-flex items-center"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </button>
  );
}

export default CopyPill;
