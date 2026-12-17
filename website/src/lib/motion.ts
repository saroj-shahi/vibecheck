import type { Transition, Variants } from 'framer-motion';

/** One easing curve for the whole site. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** Entrances and layout changes. */
export const EASE_ENTER: Transition = {
  type: 'tween',
  duration: 0.4,
  ease: EASE_OUT,
};

/** Hover, press, toggles and sliding selection pills. */
export const EASE_QUICK: Transition = {
  type: 'tween',
  duration: 0.18,
  ease: EASE_OUT,
};

export const HERO_CONTAINER_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
};

export const HERO_ITEM_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: EASE_ENTER },
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.16 as const,
};
