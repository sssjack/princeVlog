import React, { useContext, useEffect, useRef, useState } from 'react';
import { ChevronUp, Compass, Lock, Map } from 'lucide-react';
import { TreasureEnabled } from './treasure.js';
import { ISLAND_ZONES, getZoneById } from './config.js';

const MINI_PINS = {
  lighthouse: { x: 70, y: 20 },
  forest: { x: 102, y: 40 },
  dock: { x: 70, y: 49 },
  bay: { x: 93, y: 67 },
  bazaar: { x: 47, y: 64 },
  mist: { x: 20, y: 39 },
};

export function ZoneShortcuts({ isHome, activeZoneId, unlocked, onSelectZone }) {
  const enabled = useContext(TreasureEnabled);
  return (
    <div className="mini-map-zone-list">
      {ISLAND_ZONES.filter(z => enabled || z.id !== 'mist').map((z) => {
        const locked = z.id === 'mist' && !unlocked;
        const isActive = activeZoneId === z.id;
        return (
          <button
            key={z.id}
            type="button"
            className={`mini-map-zone-btn ${isActive ? 'is-active' : ''} ${locked ? 'is-locked' : ''}`}
            style={{ '--zone-accent': z.accent }}
            aria-label={`${isHome ? '定位到' : '前往'}${z.name}`}
            onClick={() => onSelectZone(z)}
          >
            <i aria-hidden="true" />
            <span>{z.name}</span>
            {locked ? <Lock size={11} /> : null}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Lightweight floating bottom-left mini island map shown when leaving the
 * homepage hero or browsing subpages. Allows returning to the full 3D island
 * or jumping/locating any of the 6 zones.
 */
export function MiniIslandMap({
  visible = false,
  isHome = false,
  activeZoneId = null,
  unlocked = false,
  onOpenFullMap,
  onSelectZone,
}) {
  const enabled = useContext(TreasureEnabled);
  const [expanded, setExpanded] = useState(false);

  const wrapper = useRef(null);
  const trigger = useRef(null);
  useEffect(() => {
    if (!visible) setExpanded(false);
    if (!visible || !expanded) return;
    const dismiss = event => {
      if (!wrapper.current?.contains(event.target)) setExpanded(false);
    };
    const onKey = event => {
      if (event.key !== 'Escape' || event.isComposing) return;
      setExpanded(false);
      trigger.current?.focus();
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', onKey);
    wrapper.current?.querySelector('.mini-map-zone-btn')?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', onKey);
    };
  }, [visible, expanded]);

  if (!visible) return null;
  const activeZone = getZoneById(activeZoneId);

  function handleZoneClick(zone) {
    setExpanded(false);
    onSelectZone?.(zone);
  }

  return (
    <aside ref={wrapper} className={`mini-island-map ${expanded ? 'is-expanded' : ''}`} aria-label="迷你人生群岛导航">
      {expanded ? (
        <div className="mini-map-popover" role="region" aria-label="六大展区快速切换">
          <div className="mini-map-pop-head">
            <span><Compass size={13} /> 展区坐标</span>
            <small>{isHome ? '点击定位' : '点击前往'}</small>
          </div>
          <ZoneShortcuts isHome={isHome} activeZoneId={activeZoneId}
            unlocked={unlocked} onSelectZone={handleZoneClick} />
        </div>
      ) : null}

      <div className="mini-map-pill">
        <button
          type="button"
          className="mini-map-main-btn"
          onClick={() => {
            setExpanded(false);
            onOpenFullMap?.();
          }}
          aria-label="打开完整人生群岛地图"
          title={isHome ? '回到顶部完整 3D 岛屿' : '返回首页完整 3D 岛屿'}
        >
          <svg viewBox="0 0 130 88" className="mini-map-svg" aria-hidden="true">
            {/* Mist islet */}
            <ellipse cx="20" cy="40" rx="13" ry="8" fill={unlocked ? '#4f7e7a' : '#94a3b8'} opacity={unlocked ? 0.95 : 0.65} />
            {/* Main island silhouette */}
            <ellipse cx="72" cy="48" rx="44" ry="26" fill="#63b35f" />
            <ellipse cx="70" cy="24" rx="16" ry="9" fill="#4f9e52" />
            <ellipse cx="94" cy="64" rx="17" ry="9" fill="#f0d38c" />
            <ellipse cx="47" cy="61" rx="15" ry="8" fill="#e5c694" />
            {/* Connecting dashed bridge */}
            <line x1="31" y1="42" x2="39" y2="45" stroke="#8d5b3e" strokeWidth="2.5" strokeDasharray={unlocked ? 'none' : '2 2'} />
            {/* 6 Zone dots */}
            {ISLAND_ZONES.filter(z => enabled || z.id !== 'mist').map((z) => {
              const pt = MINI_PINS[z.id];
              if (!pt) return null;
              const isActive = activeZoneId === z.id;
              return (
                <g key={z.id}>
                  {isActive ? (
                    <circle cx={pt.x} cy={pt.y} r="7.5" fill="none" stroke={z.accent} strokeWidth="2.2" className="mini-map-pulse" />
                  ) : null}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isActive ? 4.2 : 3.2}
                    fill={z.id === 'mist' && !unlocked ? '#64748b' : z.accent}
                    stroke="#fffdf7"
                    strokeWidth="1.4"
                  />
                </g>
              );
            })}
          </svg>
          <span className="mini-map-copy">
            <small><Map size={11} /> {activeZone ? activeZone.name : '人生群岛'}</small>
            <strong>{isHome ? '回到全景岛' : '返回 3D 岛'}</strong>
          </span>
        </button>

        <button
          type="button"
          className={`mini-map-toggle-btn ${expanded ? 'is-open' : ''}`}
          onClick={() => setExpanded((v) => !v)}
          ref={trigger}
          aria-expanded={expanded}
          aria-label={expanded ? '收起迷你岛屿展区列表' : '展开迷你岛屿展区列表'}
          title="展开或收起展区列表"
        >
          <ChevronUp size={15} />
        </button>
      </div>
    </aside>
  );
}
