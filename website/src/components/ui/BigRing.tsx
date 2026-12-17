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
 * A large, animated version of the VibeCheck mark. The arc shortens and changes
 * colour as the state moves from vibing to mid to cooked, exactly like the
 * menu bar ring.
 */
export function BigRing({ state, size = 280, className = '' }: BigRingProps) {
  const maskId = `big-ring-notch-${useId().replace(/:/g, '')}`;
  const arc = (RING_ARC[state] / 360) * CIRCUMFERENCE;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="196 196 632 632"
      width={size}
      height={size}
      className={`big-ring shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="196" y="196" width="632" height="632">
          <rect x="196" y="196" width="632" height="632" fill="#FFFFFF" />
          <path d="M545 479 L660 364" fill="none" stroke="#000000" strokeWidth="36" strokeLinecap="round" />
        </mask>
      </defs>

      {/* Track */}
      <circle cx="512" cy="512" r={R} fill="none" stroke="var(--hairline)" strokeWidth="72" />

      {/* Live arc, starting from the same angle as the brand mark */}
      <circle
        className="big-ring__arc"
        cx="512"
        cy="512"
        r={R}
        fill="none"
        stroke={RING_COLOR[state]}
        strokeWidth="72"
        strokeLinecap="round"
        strokeDasharray={`${arc} ${CIRCUMFERENCE - arc}`}
        transform="rotate(-20 512 512)"
      />

      {/* Machined knob with its notch */}
      <circle cx="512" cy="512" r="152" fill="var(--mark-ink)" mask={`url(#${maskId})`} />
    </svg>
  );
}

export default BigRing;
