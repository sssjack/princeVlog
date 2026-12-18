import React from 'react';
import { Clock, Compass, MapPin } from 'lucide-react';

export function ZoneTransition({ zone, yearWarp }) {
  if (!zone && !yearWarp) return null;

  if (yearWarp) {
    return (
      <div
        className="zone-transition-overlay is-year-warp"
        style={{
          '--zone-accent': yearWarp.accent || '#dc4a2d',
          '--warp-bg': yearWarp.bg || '#f7e6c4',
        }}
        role="status"
        aria-live="polite"
      >
        <div className="zone-transition-card is-warp">
          <span className="zone-transition-code">
            <Clock size={15} /> TIME LIGHTHOUSE · {yearWarp.code || 'WARP'} · {yearWarp.era || '年度跃迁'}
          </span>
          <strong className="warp-year-display">{yearWarp.year}</strong>
          <h2>{yearWarp.subtitle || `正在前往 ${yearWarp.year} 年度档案`}</h2>
          {yearWarp.city ? (
            <p className="warp-year-city"><MapPin size={13} /> {yearWarp.city}</p>
          ) : null}
          <div className="zone-transition-bar"><i /></div>
        </div>
      </div>
    );
  }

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
