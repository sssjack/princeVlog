import React from 'react';

/**
 * Layer 3: Archival museum paper texture.
 * Pure inline SVG procedural fractal noise + ultra-delicate paper fibers.
 * Zero external images; low opacity so typography stays razor-sharp.
 */
export const PaperTexture = React.memo(function PaperTexture({ quiet = false }) {
  return (
    <div className={`atlas-layer atlas-paper ${quiet ? 'is-quiet' : ''}`} aria-hidden="true">
      <svg className="atlas-paper-svg" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="atlas-paper-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="3"
              stitchTiles="stitch"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.36  0 0 0 0 0.30  0 0 0 0 0.22  0 0 0 0.08 0"
              in="noise"
            />
          </filter>
          <pattern id="atlas-paper-fibers" width="220" height="220" patternUnits="userSpaceOnUse">
            <path d="M18 32 Q28 29 36 34" stroke="#8a7459" strokeWidth="0.6" opacity="0.16" fill="none" />
            <path d="M142 68 Q154 74 162 69" stroke="#7d6c56" strokeWidth="0.55" opacity="0.14" fill="none" />
            <path d="M74 156 Q80 148 92 152" stroke="#8a7459" strokeWidth="0.5" opacity="0.14" fill="none" />
            <path d="M188 184 Q196 178 205 182" stroke="#6f6250" strokeWidth="0.55" opacity="0.12" fill="none" />
            <circle cx="48" cy="112" r="0.65" fill="#7c6850" opacity="0.16" />
            <circle cx="172" cy="134" r="0.55" fill="#7c6850" opacity="0.14" />
            <circle cx="116" cy="24" r="0.6" fill="#7c6850" opacity="0.13" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" filter="url(#atlas-paper-grain)" />
        <rect width="100%" height="100%" fill="url(#atlas-paper-fibers)" />
      </svg>
    </div>
  );
});
