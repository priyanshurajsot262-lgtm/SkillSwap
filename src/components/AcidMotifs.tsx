import React from 'react';

export const ThornStar: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    aria-hidden="true"
    className={className}
  >
    <path d="M16 0L19.4 11.4L32 16L19.4 20.6L16 32L12.6 20.6L0 16L12.6 11.4L16 0Z" />
  </svg>
);

export const AcidMarquee: React.FC<{ text: string; reverse?: boolean }> = ({
  text,
  reverse = false,
}) => {
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden border-y border-white/15 bg-black py-1.5 select-none"
    >
      <div
        className="animate-acid-marquee flex items-center gap-8 font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#CCFF00]"
        style={reverse ? { animationDirection: 'reverse' } : undefined}
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <span key={idx} className="inline-flex items-center gap-4 whitespace-nowrap">
            <span>{text}</span>
            <ThornStar className="h-3 w-3 text-[#FF00FF]" />
          </span>
        ))}
      </div>
    </div>
  );
};

export const LiquidVoidBackdrop: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-black">
      {/* SVG Wavy / Liquid Distortion Filter */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id="wavy">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.015 0.025"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" />
          </filter>
        </defs>
      </svg>

      {/* Drifting Liquid Chrome Amoeba Blobs */}
      <div
        className="animate-liquid-drift absolute -left-24 top-16 h-[420px] w-[420px] opacity-25 blur-2xl"
        style={{
          borderRadius: '20% 80% 30% 70% / 50% 20% 80% 50%',
          background:
            'radial-gradient(circle at 30% 30%, #FFFFFF 0%, #888888 38%, #CCFF00 72%, transparent 100%)',
          filter: 'url(#wavy) blur(42px)',
        }}
      />
      <div
        className="animate-liquid-drift-slow absolute -right-28 top-1/3 h-[460px] w-[460px] opacity-22 blur-2xl"
        style={{
          borderRadius: '60% 40% 70% 30% / 30% 60% 40% 70%',
          background:
            'radial-gradient(circle at 60% 40%, #FF00FF 0%, #00F0FF 48%, #111111 85%, transparent 100%)',
        }}
      />
      <div
        className="animate-liquid-drift absolute bottom-0 left-1/3 h-[360px] w-[480px] opacity-18 blur-3xl"
        style={{
          borderRadius: '40% 60% 25% 75% / 65% 35% 65% 35%',
          background:
            'radial-gradient(circle at 50% 50%, #00F0FF 0%, #CCFF00 45%, transparent 80%)',
        }}
      />

      {/* Film / Digital Grain Overlay */}
      <div className="acid-noise absolute inset-0" />
    </div>
  );
};
