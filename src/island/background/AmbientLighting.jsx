import React from 'react';

/**
 * Layer 2: Restrained watercolor / window-sunlight ambient washes.
 * 4 corner pools + a soft slow cursor light halo, modulated by route theme & day period.
 */
export const AmbientLighting = React.memo(function AmbientLighting({ quiet = false, yearAccent = '' }) {
  const customStyle = yearAccent ? { '--atlas-year-accent': yearAccent } : undefined;
  return (
    <div className={`atlas-layer atlas-ambient ${quiet ? 'is-quiet' : ''}`} style={customStyle} aria-hidden="true">
      <span className="atlas-wash atlas-wash-tl" />
      <span className="atlas-wash atlas-wash-tr" />
      <span className="atlas-wash atlas-wash-bl" />
      <span className="atlas-wash atlas-wash-br" />
      {!quiet ? <span className="atlas-cursor-glow" /> : null}
    </div>
  );
});
