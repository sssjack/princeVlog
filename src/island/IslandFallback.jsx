import React from 'react';
import { LockKeyhole, Milk, Sparkle } from 'lucide-react';
import chart from '../assets/island-chart.webp';
import { ISLAND_ZONES } from './config.js';
import { TREASURE_EXHIBITS } from './treasure.js';
import './islandChart.css';

// Native artwork coordinates: [center X, center Y, hit width, hit height].
// The image and the hit layer share one aspect-ratio box at every breakpoint.
const zones = {
  dock: [963, 507, 263, 197],
  lighthouse: [1230, 233, 186, 311],
  forest: [1244, 580, 264, 204],
  bay: [992, 707, 198, 176],
  bazaar: [692, 449, 263, 208],
  mist: [508, 124, 300, 168],
};
const treasures = {
  'golden-ticket': [827, 602],
  'mist-key': [1096, 298],
  'hidden-notebook': [1387, 603],
  'mini-camera': [1126, 790],
  'flashlight-2024': [559, 569],
};

function position([x, y, width, height]) {
  return {
    left: `${100 * x / 1586}%`,
    top: `${100 * y / 992}%`,
    width: width && `${100 * width / 1586}%`,
    height: height && `${100 * height / 992}%`,
  };
}

export function IslandFallback({
  periodId = 'afternoon',
  unlocked = false,
  found = [],
  treasureEnabled = true,
  highlightedZoneId = null,
  onHoverZone = () => {},
  onSelectZone = () => {},
  onCollectExhibit = () => {},
  onMascotClick = () => {},
  onEggClick = () => {},
}) {
  const foundSet = new Set(found);
  return (
    <div className="island-fallback island-chart" data-period={periodId} role="group" aria-label="人生群岛交互地图">
      <div className="island-chart-world">
        <img src={chart} width="1586" height="992" alt="" draggable="false" fetchPriority="high" />
        {ISLAND_ZONES.map(({ id, name }) => {
          if (!zones[id] || (!treasureEnabled && id === 'mist')) return null;
          const locked = id === 'mist' && !unlocked;
          return (
            <button
              key={id}
              type="button"
              className={`chart-spot chart-zone chart-${id}${highlightedZoneId === id ? ' is-active' : ''}`}
              aria-label={locked ? `${name}（未解锁）` : name}
              style={position(zones[id])}
              onMouseEnter={() => onHoverZone(id)}
              onMouseLeave={() => onHoverZone(null)}
              onFocus={() => onHoverZone(id)}
              onBlur={() => onHoverZone(null)}
              onClick={() => onSelectZone(id)}
            >
              <span>{locked && <LockKeyhole size={13} aria-hidden="true" />}{name}</span>
            </button>
          );
        })}
        <button
          type="button"
          className="chart-spot chart-zone"
          style={position([696, 715, 182, 183])}
          onClick={onMascotClick}
        >
          <span>馆长岛岛</span>
        </button>
        <button
          type="button"
          className="chart-spot chart-bottle"
          style={position([1398, 841])}
          onClick={() => onEggClick('bottle')}
        >
          <Milk size={22} aria-hidden="true" />
          <span>漂流瓶</span>
        </button>
        {TREASURE_EXHIBITS.map(({ id, shortName }) => {
          if (!treasures[id] || foundSet.has(id)) return null;
          return (
            <button
              type="button"
              key={id}
              className="chart-spot chart-treasure"
              style={position(treasures[id])}
              aria-label={`拾取${shortName}`}
              onClick={() => onCollectExhibit(id)}
            >
              <Sparkle size={17} aria-hidden="true" />
              <span>{shortName}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
