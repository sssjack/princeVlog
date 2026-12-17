import React from 'react';
import { Compass } from 'lucide-react';

export function ZoneTransition({ zone }) {
  if (!zone) return null;
  return (
    <div className="zone-transition-overlay" style={{ '--zone-accent': zone.accent }} role="status" aria-live="polite">
      <div className="zone-transition-card">
        <span className="zone-transition-code">
          <Compass size={15} /> {zone.code} · {zone.enName}
        </span>
        <h2>{zone.name}</h2>
        <p>{zone.enterBlurb}</p>
        <div className="zone-transition-bar"><i /></div>
      </div>
    </div>
  );
}
