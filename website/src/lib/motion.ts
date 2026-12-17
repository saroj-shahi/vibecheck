import type { Transition, Variants } from 'framer-motion';

export const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const SNAPPY_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.72,
};

export const HERO_CONTAINER_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

export const HERO_ITEM_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
    filter: 'blur(8px)',
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: APPLE_SPRING as Transition,
  },
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.16 as const,
};
