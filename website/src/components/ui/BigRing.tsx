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

const POINTER_ANGLE: Record<RingState, number> = {
  vibing: 0,
  mid: -102,
  cooked: -198,
};

const POINTER_CORE_COLOR: Record<RingState, string> = {
  vibing: '#72F3D1',
  mid: '#FFD466',
  cooked: '#FF7A85',
};

const R = 268;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** 16 etched radial ticks around the outer track; index 14 sits in the 1–2 o'clock verdict gap. */
const TICK_ANGLES = Array.from({ length: 16 }, (_, i) => i * 22.5).filter((deg) => deg !== 315);

export interface BigRingProps {
  state: RingState;
  size?: number;
  className?: string;
}

/**
 * The VibeCheck Mood Dial rendered as a tactile machined object: 16 etched ticks,
 * a recessed anodized groove with a glowing gradient arc, a verdict checkmark in the
 * 1–2 o'clock gap, and a brushed satin-titanium knob whose lit pointer tracks the state.
 */
export function BigRing({ state, size = 280, className = '' }: BigRingProps) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `ring-${name}-${uid}`;
  const arc = (RING_ARC[state] / 360) * CIRCUMFERENCE;
  const dash = `${arc} ${CIRCUMFERENCE - arc}`;
  const pointerAngle = POINTER_ANGLE[state];

  const arcGradientId =
    state === 'vibing' ? id('grad-vibing') : state === 'mid' ? id('grad-mid') : id('grad-cooked');

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="110 110 804 804"
      width={size}
      height={size}
      className={`big-ring shrink-0 overflow-visible ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        {/* Brand gradient (135deg Mint -> Sky -> Violet) and elevated state gradients */}
        <linearGradient id={id('grad-vibing')} x1="250" y1="250" x2="774" y2="774" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3DE0B5" />
          <stop offset="52%" stopColor="#36B6F2" />
          <stop offset="100%" stopColor="#8B6CFF" />
        </linearGradient>

        <linearGradient id={id('grad-mid')} x1="250" y1="250" x2="774" y2="774" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE07D" />
          <stop offset="55%" stopColor="#FFC542" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>

        <linearGradient id={id('grad-cooked')} x1="250" y1="250" x2="774" y2="774" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A95" />
          <stop offset="55%" stopColor="#FF5E6C" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>

        {/* Groove: darker at its walls, so it reads as cut into the anodized plate */}
        <radialGradient id={id('groove')} cx="512" cy="512" r="320" gradientUnits="userSpaceOnUse">
          <stop offset="0.62" stopColor="var(--ring-groove-edge)" />
          <stop offset="0.84" stopColor="var(--ring-groove)" />
          <stop offset="1" stopColor="var(--ring-groove-edge)" />
        </radialGradient>

        {/* Gloss across the enamel arc, lit from the top left */}
        <linearGradient id={id('gloss')} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.24" />
        </linearGradient>

        {/* Outer knurled chamfer ring + satin-titanium knob face */}
        <linearGradient id={id('chamfer')} x1="0.15" y1="0.1" x2="0.85" y2="0.9">
          <stop offset="0%" stopColor="#F4F6FA" />
          <stop offset="48%" stopColor="#B8C0CE" />
          <stop offset="100%" stopColor="#6E7687" />
        </linearGradient>

        <radialGradient id={id('knob')} cx="0.36" cy="0.28" r="0.88">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="38%" stopColor="#E5E9F0" />
          <stop offset="76%" stopColor="#C1C8D5" />
          <stop offset="100%" stopColor="#949CAE" />
        </radialGradient>

        <linearGradient id={id('bevel')} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="1" stopColor="#4F5666" stopOpacity="0.6" />
        </linearGradient>

        <filter id={id('arc-glow')} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="16" />
        </filter>

        <filter id={id('check-glow')} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="0" stdDeviation="7" floodColor="#3DE0B5" floodOpacity="0.55" />
        </filter>

        <filter id={id('lift')} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000000" floodOpacity="var(--ring-shadow)" />
        </filter>

        <filter id={id('arc-lift')} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000000" floodOpacity="0.35" />
        </filter>

        <clipPath id={id('knob-clip')}>
          <circle cx="512" cy="512" r="146" />
        </clipPath>
      </defs>

      {/* Outer etched radial ticks on the anodized plate */}
      <g opacity="0.55">
        {TICK_ANGLES.map((deg) => (
          <line
            key={deg}
            x1="858"
            y1="512"
            x2="878"
            y2="512"
            stroke="var(--text-tertiary)"
            strokeWidth="3.5"
            strokeLinecap="round"
            transform={`rotate(${deg} 512 512)`}
          />
        ))}
      </g>

      {/* Recessed groove the glowing arc sits inside */}
      <circle cx="512" cy="512" r={R} fill="none" stroke={`url(#${id('groove')})`} strokeWidth="88" />
      <circle cx="512" cy="512" r={R + 44} fill="none" stroke="var(--ring-rim)" strokeWidth="2" />
      <circle cx="512" cy="512" r={R - 44} fill="none" stroke="var(--ring-rim)" strokeWidth="2" opacity="0.65" />

      {/* Ambient under-glow illuminating the groove */}
      <g
        transform="rotate(-20 512 512)"
        filter={`url(#${id('arc-glow')})`}
        className="opacity-25 dark:opacity-50"
      >
        <circle
          className="big-ring__arc"
          cx="512"
          cy="512"
          r={R}
          fill="none"
          stroke={`url(#${arcGradientId})`}
          strokeWidth="70"
          strokeLinecap="round"
          strokeDasharray={dash}
        />
      </g>

      {/* Enamel arc with directional gloss and crisp outer specular line */}
      <g filter={`url(#${id('arc-lift')})`} transform="rotate(-20 512 512)">
        <circle
          className="big-ring__arc"
          cx="512"
          cy="512"
          r={R}
          fill="none"
          stroke={`url(#${arcGradientId})`}
          strokeWidth="66"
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
          strokeWidth="66"
          strokeLinecap="round"
          strokeDasharray={dash}
        />
        <circle
          className="big-ring__arc"
          cx="512"
          cy="512"
          r={R + 22}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.36"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={`${(arc * (R + 22)) / R} ${CIRCUMFERENCE * 2}`}
        />
      </g>

      {/* Verdict checkmark sitting in the 1–2 o'clock gap when Vibing */}
      <g
        className="big-ring__check"
        filter={`url(#${id('check-glow')})`}
        style={{
          opacity: state === 'vibing' ? 1 : 0,
          transform: state === 'vibing' ? 'scale(1)' : 'scale(0.72)',
        }}
      >
        <path
          d="M666 326 L695 355 L746 296"
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="22"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M666 326 L695 355 L746 296"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.55"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Brushed satin-titanium machined knob + rotating lit pointer */}
      <g filter={`url(#${id('lift')})`}>
        {/* Outer chamfered titanium rim */}
        <circle cx="512" cy="512" r="158" fill={`url(#${id('chamfer')})`} />
        <circle cx="512" cy="512" r="157" fill="none" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1.5" />
        {/* Main brushed knob face */}
        <circle cx="512" cy="512" r="146" fill={`url(#${id('knob')})`} />
        <circle cx="512" cy="512" r="145" fill="none" stroke={`url(#${id('bevel')})`} strokeWidth="3.5" />
        {/* Subtle machined center lathe ring */}
        <circle cx="512" cy="512" r="132" fill="none" stroke="#000000" strokeOpacity="0.06" strokeWidth="1" />

        {/* Rotating pointer groove + luminous core line */}
        <g
          className="big-ring__knob-pointer"
          clipPath={`url(#${id('knob-clip')})`}
          style={{ transform: `rotate(${pointerAngle}deg)` }}
        >
          <path
            d="M526 498 L658 366"
            fill="none"
            stroke="var(--ring-notch)"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <path
            d="M532 492 L658 366"
            fill="none"
            stroke={POINTER_CORE_COLOR[state]}
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.92"
          />
          <path
            d="M542 482 L656 368"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      </g>
    </svg>
  );
}

export default BigRing;
