import { useId } from 'react';

export type VibeMarkState = 'vibing' | 'mid' | 'cooked' | 'brand';

export interface VibeMarkProps {
  state?: VibeMarkState;
  size?: number;
  monochrome?: boolean;
  showCheck?: boolean;
  className?: string;
  'aria-hidden'?: boolean;
}

export function VibeMark({
  state = 'brand',
  size = 28,
  monochrome = false,
  showCheck = true,
  className = '',
  'aria-hidden': ariaHidden = true,
}: VibeMarkProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `vibe-ring-${uid}`;
  const maskId = `vibe-notch-${uid}`;

  const ringStroke = monochrome
    ? 'currentColor'
    : state === 'brand'
      ? `url(#${gradId})`
      : state === 'vibing'
        ? '#3DE0B5'
        : state === 'mid'
          ? '#FFC542'
          : '#FF5E6C';

  const inkFill = monochrome ? 'currentColor' : 'var(--mark-ink)';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="196 196 632 632"
      width={size}
      height={size}
      className={`shrink-0 ${className}`.trim()}
      aria-hidden={ariaHidden}
    >
      <defs>
        <linearGradient id={gradId} x1="0.1" y1="0.15" x2="0.9" y2="0.9">
          <stop offset="0" stopColor="#3DE0B5" />
          <stop offset="0.5" stopColor="#36B6F2" />
          <stop offset="1" stopColor="#8B6CFF" />
        </linearGradient>
        <mask id={maskId} maskUnits="userSpaceOnUse" x="196" y="196" width="632" height="632">
          <rect x="196" y="196" width="632" height="632" fill="#FFFFFF" />
          <path
            d="M545 479 L660 364"
            fill="none"
            stroke="#000000"
            strokeWidth="36"
            strokeLinecap="round"
          />
        </mask>
      </defs>

      {/* 310° Vibe Ring with gap centered at 1–2 o'clock */}
      <circle
        cx="512"
        cy="512"
        r="268"
        fill="none"
        stroke={ringStroke}
        strokeWidth="72"
        strokeLinecap="round"
        strokeDasharray="1450.0 233.9"
        transform="rotate(-20 512 512)"
      />

      {/* Solid machined knob with notch pointing at the gap */}
      <circle cx="512" cy="512" r="152" fill={inkFill} mask={`url(#${maskId})`} />

      {/* Verdict check in the gap */}
      {showCheck ? (
        <path
          d="M652 320 L688 356 L754 286"
          fill="none"
          stroke={inkFill}
          strokeWidth="48"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

export default VibeMark;
