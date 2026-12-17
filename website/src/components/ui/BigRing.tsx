import { useId } from 'react';

export type RingState = 'vibing' | 'mid' | 'cooked';

/** Arc length per state, in degrees: the same geometry the app's menu bar ring uses. */
export const RING_ARC: Record<RingState, number> = {
  vibing: 310,
  mid: 208,
  cooked: 112,
};

export const RING_COLOR: Record<RingState, string> = {
  vibing: 'var(--accent-primary)',
  mid: 'var(--accent-mid)',
  cooked: 'var(--accent-cooked)',
};

const R = 268;
const CIRCUMFERENCE = 2 * Math.PI * R;

export interface BigRingProps {
  state: RingState;
  size?: number;
  className?: string;
}

/**
 * The VibeCheck mark rendered as a physical object: a recessed groove, a glossy
 * enamel arc that shortens and changes colour with the state, and a machined
 * aluminium knob. All light comes from the top left and all shadows are neutral.
 */
export function BigRing({ state, size = 280, className = '' }: BigRingProps) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `ring-${name}-${uid}`;
  const arc = (RING_ARC[state] / 360) * CIRCUMFERENCE;
  const dash = `${arc} ${CIRCUMFERENCE - arc}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="150 150 724 724"
      width={size}
      height={size}
      className={`big-ring shrink-0 overflow-visible ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        {/* Groove: darker at its walls, so it reads as cut into the surface */}
        <radialGradient id={id('groove')} cx="512" cy="512" r="320" gradientUnits="userSpaceOnUse">
          <stop offset="0.62" stopColor="var(--ring-groove-edge)" />
          <stop offset="0.84" stopColor="var(--ring-groove)" />
          <stop offset="1" stopColor="var(--ring-groove-edge)" />
        </radialGradient>

        {/* Gloss across the enamel arc, lit from the top left */}
        <linearGradient id={id('gloss')} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>

        {/* Brushed aluminium knob */}
        <radialGradient id={id('knob')} cx="0.38" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#FBFCFD" />
          <stop offset="0.55" stopColor="#DCE0E6" />
          <stop offset="1" stopColor="#A9AFBA" />
        </radialGradient>
        <linearGradient id={id('bevel')} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#5B6270" stopOpacity="0.55" />
        </linearGradient>

        <filter id={id('lift')} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000000" floodOpacity="var(--ring-shadow)" />
        </filter>
        <filter id={id('arc-lift')} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.35" />
        </filter>

        <clipPath id={id('knob-clip')}>
          <circle cx="512" cy="512" r="150" />
        </clipPath>

        <mask id={id('notch')} maskUnits="userSpaceOnUse" x="150" y="150" width="724" height="724">
          <rect x="150" y="150" width="724" height="724" fill="#FFFFFF" />
          <path d="M545 479 L660 364" fill="none" stroke="#000000" strokeWidth="36" strokeLinecap="round" />
        </mask>
      </defs>

      {/* Groove the arc sits in */}
      <circle cx="512" cy="512" r={R} fill="none" stroke={`url(#${id('groove')})`} strokeWidth="92" />
      <circle cx="512" cy="512" r={R + 46} fill="none" stroke="var(--ring-rim)" strokeWidth="2" />
      <circle cx="512" cy="512" r={R - 46} fill="none" stroke="var(--ring-rim)" strokeWidth="2" opacity="0.6" />

      {/* Enamel arc, its gloss on top */}
      <g filter={`url(#${id('arc-lift')})`} transform="rotate(-20 512 512)">
        <circle
          className="big-ring__arc"
          cx="512"
          cy="512"
          r={R}
          fill="none"
          stroke={RING_COLOR[state]}
          strokeWidth="72"
          strokeLinecap="round"
          strokeDasharray={dash}
        />
        <circle
          className="big-ring__arc"
          cx="512"
          cy="512"
          r={R}
          fill="none"
          stroke={`url(#${id('gloss')})`}
          strokeWidth="72"
          strokeLinecap="round"
          strokeDasharray={dash}
        />
        {/* Thin specular line along the arc's outer edge */}
        <circle
          className="big-ring__arc"
          cx="512"
          cy="512"
          r={R + 24}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.35"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(arc * (R + 24)) / R} ${CIRCUMFERENCE * 2}`}
        />
      </g>

      {/* Machined knob with its notch */}
      <g filter={`url(#${id('lift')})`}>
        <circle cx="512" cy="512" r="152" fill={`url(#${id('knob')})`} mask={`url(#${id('notch')})`} />
        <circle
          cx="512"
          cy="512"
          r="150"
          fill="none"
          stroke={`url(#${id('bevel')})`}
          strokeWidth="4"
          mask={`url(#${id('notch')})`}
        />
        {/* The notch as a recessed slot, so it reads on light and dark */}
        <path
          d="M545 479 L660 364"
          fill="none"
          stroke="var(--ring-notch)"
          strokeWidth="30"
          strokeLinecap="round"
          clipPath={`url(#${id('knob-clip')})`}
        />
      </g>
    </svg>
  );
}

export default BigRing;
