import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { APPLE_SPRING } from '../../lib/motion';
import { GlassSurface } from '../ui/GlassSurface';
import type { GuideShot } from './types';

export interface ShotLightboxProps {
  shot: GuideShot | null;
  onClose: () => void;
}

export function ShotLightbox({ shot, onClose }: ShotLightboxProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!shot) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [shot, onClose]);

  return (
    <AnimatePresence>
      {shot ? (
        <motion.div
          key="shot-lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shot-lightbox-title"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/70 backdrop-blur-md"
        >
          <motion.div
            key={shot.src}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={APPLE_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl"
          >
            <GlassSurface
              variant="popover"
              className="overflow-hidden p-3 sm:p-4"
            >
              <div className="flex items-center justify-between gap-3 px-2 pb-3 border-b border-[var(--hairline)]">
                <div className="min-w-0">
                  <h3
                    id="shot-lightbox-title"
                    className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate"
                  >
                    {shot.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {shot.tag}
                  </p>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close screenshot preview"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[var(--hairline)] bg-[var(--glass-bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--glass-bg-hover)] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-3 rounded-2xl overflow-hidden bg-[var(--bg-elevated)] border border-[var(--hairline)] flex items-center justify-center p-2 sm:p-4 max-h-[75vh]">
                <img
                  src={shot.src}
                  alt={shot.alt}
                  className="max-h-[68vh] w-auto max-w-full object-contain rounded-xl"
                />
              </div>

              <p className="mt-2.5 px-2 text-xs text-[var(--text-tertiary)]">
                {shot.alt}
              </p>
            </GlassSurface>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

export default ShotLightbox;
