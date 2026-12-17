export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Top atmospheric soft radial illumination */}
      <div
        className="absolute inset-x-0 -top-40 h-[560px] opacity-90"
        style={{
          background:
            'radial-gradient(62% 52% at 50% 0%, var(--orb-1) 0%, transparent 72%)',
        }}
      />

      {/* Organic slow-drifting low-contrast mesh light orbs for Liquid Glass refraction */}
      <div
        className="ambient-orb-a absolute -top-28 left-[8%] h-[420px] w-[420px] rounded-full blur-[110px]"
        style={{ background: 'var(--orb-1)' }}
      />
      <div
        className="ambient-orb-b absolute top-[18%] right-[6%] h-[460px] w-[460px] rounded-full blur-[125px]"
        style={{ background: 'var(--orb-2)' }}
      />
      <div
        className="ambient-orb-c absolute bottom-[8%] left-[28%] h-[400px] w-[480px] rounded-full blur-[130px]"
        style={{ background: 'var(--orb-3)' }}
      />
    </div>
  );
}

export default AmbientBackdrop;
