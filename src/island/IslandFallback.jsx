import React from 'react';
import { DAY_PERIODS, ISLAND_ZONES } from './config.js';

/**
 * Hand-crafted 2.5D illustrated isometric SVG fallback island map.
 * Used when WebGL is unavailable, in low-power/lightweight mode, or in tests.
 */
export function IslandFallback({
  periodId = 'afternoon',
  unlocked = false,
  found = [],
  highlightedZoneId = null,
  onHoverZone = () => {},
  onSelectZone = () => {},
  onCollectExhibit = () => {},
  onMascotClick = () => {},
  onEggClick = () => {},
}) {
  const period = DAY_PERIODS[periodId] || DAY_PERIODS.afternoon;
  const foundSet = new Set(found);
  const pins = {
    lighthouse: { x: 505, y: 170, label: '时间灯塔', sub: 'TIME LIGHTHOUSE' },
    forest: { x: 705, y: 295, label: '思想森林', sub: 'THOUGHT FOREST' },
    dock: { x: 495, y: 345, label: '中央码头', sub: 'CENTRAL DOCK' },
    bay: { x: 645, y: 455, label: '记忆海湾', sub: 'MEMORY BAY' },
    bazaar: { x: 335, y: 430, label: '不正经集市', sub: 'BAZAAR' },
    mist: { x: 185, y: 280, label: unlocked ? '迷雾收藏岛' : '迷雾收藏岛（未解锁）', sub: unlocked ? 'UNLOCKED' : 'LOCKED' },
  };

  return (
    <div
      className="island-fallback"
      style={{
        background: `linear-gradient(180deg, ${period.skyTop} 0%, ${period.skyMid} 42%, ${period.oceanShallow} 68%, ${period.oceanDeep} 100%)`,
      }}
    >
      <svg viewBox="0 0 1000 620" className="island-fallback-svg" role="img" aria-label="人生群岛交互地图">
        <defs>
          <linearGradient id="islGrass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#72c76b" />
            <stop offset="100%" stopColor="#499b4f" />
          </linearGradient>
          <linearGradient id="islRock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c89566" />
            <stop offset="100%" stopColor="#6f4f40" />
          </linearGradient>
        </defs>

        {/* Soft drifting clouds */}
        <g fill="#ffffff" opacity={period.isDark ? 0.25 : 0.82}>
          <ellipse cx="180" cy="110" rx="68" ry="24" />
          <ellipse cx="215" cy="98" rx="42" ry="20" />
          <ellipse cx="790" cy="118" rx="78" ry="26" />
          <ellipse cx="835" cy="106" rx="44" ry="20" />
        </g>

        {/* Shoreline foam */}
        <ellipse cx="515" cy="378" rx="310" ry="158" fill="#e6fbff" opacity="0.32" />
        <ellipse cx="185" cy="312" rx="108" ry="60" fill="#e6fbff" opacity="0.28" />

        {/* Mist Vault Island (West) */}
        <g
          className="svg-zone"
          onMouseEnter={() => onHoverZone('mist')}
          onMouseLeave={() => onHoverZone(null)}
          onClick={() => onSelectZone('mist')}
        >
          <polygon points="105,310 265,310 218,395 148,388" fill="#5b463c" />
          <ellipse cx="185" cy="306" rx="88" ry="44" fill="#4f7e7a" />
          <rect x="160" y="254" width="50" height="44" rx="4" fill="#1e3a4c" />
          <path d="M156,256 Q185,212 214,256 Z" fill="#f2b705" />
          {!unlocked && (
            <g fill="#e6f4f5" opacity="0.72">
              <ellipse cx="150" cy="285" rx="38" ry="18" />
              <ellipse cx="215" cy="272" rx="44" ry="20" />
              <ellipse cx="185" cy="245" rx="36" ry="15" />
            </g>
          )}
        </g>

        {/* Connecting bridge */}
        <line
          x1="264"
          y1="322"
          x2="318"
          y2="334"
          stroke="#9c6644"
          strokeWidth="12"
          strokeDasharray={unlocked ? 'none' : '10 10'}
          opacity={unlocked ? 1 : 0.65}
        />

        {/* Main Floating Island */}
        <polygon points="240,368 790,368 655,540 385,545" fill="url(#islRock)" />
        <ellipse cx="515" cy="364" rx="285" ry="138" fill="url(#islGrass)" />
        {/* North cliff */}
        <ellipse cx="505" cy="252" rx="106" ry="52" fill="#58ad59" />
        {/* East forest hill */}
        <ellipse cx="705" cy="332" rx="105" ry="56" fill="#418f48" />
        {/* Southeast sandy cove */}
        <ellipse cx="645" cy="456" rx="105" ry="50" fill="#f4dc9c" />
        {/* Southwest bazaar plaza */}
        <ellipse cx="335" cy="436" rx="92" ry="44" fill="#e9cfa4" />
        {/* Center plaza */}
        <ellipse cx="495" cy="358" rx="68" ry="34" fill="#e8decb" />

        {/* Time Lighthouse */}
        <g
          className="svg-zone"
          onMouseEnter={() => onHoverZone('lighthouse')}
          onMouseLeave={() => onHoverZone(null)}
          onClick={() => onSelectZone('lighthouse')}
        >
          <polygon points="486,238 524,238 517,138 493,138" fill="#fbf4e4" />
          <polygon points="489,202 521,202 519,176 491,176" fill="#e55c38" />
          <rect x="492" y="118" width="26" height="22" fill="#ffe082" />
          <polygon points="486,120 505,94 524,120" fill="#c44225" />
        </g>

        {/* Thought Forest Library */}
        <g
          className="svg-zone"
          onMouseEnter={() => onHoverZone('forest')}
          onMouseLeave={() => onHoverZone(null)}
          onClick={() => onSelectZone('forest')}
        >
          <rect x="676" y="294" width="58" height="44" rx="4" fill="#f5e4c3" />
          <polygon points="666,296 705,250 744,296" fill="#334e68" />
          <circle cx="705" cy="316" r="10" fill="#ffd269" />
          <polygon points="642,326 658,284 674,326" fill="#23663e" />
          <polygon points="738,328 756,278 774,328" fill="#2b7a4b" />
        </g>

        {/* Central Dock Pavilion */}
        <g
          className="svg-zone"
          onMouseEnter={() => onHoverZone('dock')}
          onMouseLeave={() => onHoverZone(null)}
          onClick={() => onSelectZone('dock')}
        >
          <rect x="458" y="318" width="74" height="42" rx="4" fill="#fbf4e4" />
          <polygon points="448,320 495,286 542,320" fill="#e55c38" />
          <rect x="462" y="310" width="66" height="14" fill="#1b3545" />
          <rect x="486" y="336" width="18" height="24" fill="#ffd269" />
          <rect x="478" y="486" width="34" height="58" fill="#9c6644" />
        </g>

        {/* Memory Bay Camera */}
        <g
          className="svg-zone"
          onMouseEnter={() => onHoverZone('bay')}
          onMouseLeave={() => onHoverZone(null)}
          onClick={() => onSelectZone('bay')}
        >
          <rect x="615" y="426" width="58" height="38" rx="6" fill="#2b3440" />
          <circle cx="644" cy="445" r="12" fill="#38bdf8" stroke="#e2e8f0" strokeWidth="3" />
          <rect x="630" y="416" width="24" height="10" rx="3" fill="#e2e8f0" />
        </g>

        {/* Whimsical Bazaar Ferris Wheel */}
        <g
          className="svg-zone"
          onMouseEnter={() => onHoverZone('bazaar')}
          onMouseLeave={() => onHoverZone(null)}
          onClick={() => onSelectZone('bazaar')}
        >
          <circle cx="338" cy="396" r="34" fill="none" stroke="#e55c38" strokeWidth="5" />
          <line x1="338" y1="396" x2="316" y2="444" stroke="#ffffff" strokeWidth="4" />
          <line x1="338" y1="396" x2="360" y2="444" stroke="#ffffff" strokeWidth="4" />
          <circle cx="338" cy="362" r="6" fill="#facc15" />
          <circle cx="372" cy="396" r="6" fill="#38bdf8" />
          <circle cx="304" cy="396" r="6" fill="#34d399" />
        </g>

        {/* Daodao Mascot */}
        <g className="svg-zone" onClick={onMascotClick} transform="translate(495, 392)">
          <ellipse cx="0" cy="0" rx="16" ry="18" fill="#8d5534" />
          <ellipse cx="0" cy="3" rx="10" ry="11" fill="#f6e7cf" />
          <circle cx="0" cy="-20" r="14" fill="#c48f65" />
          <ellipse cx="0" cy="-32" rx="18" ry="5" fill="#e6c587" />
          <rect x="-10" y="-42" width="20" height="10" rx="3" fill="#e6c587" />
          <circle cx="-5" cy="-21" r="2.2" fill="#1f1612" />
          <circle cx="5" cy="-21" r="2.2" fill="#1f1612" />
        </g>

        {/* Interactive Drift Bottle */}
        <g className="svg-zone" onClick={() => onEggClick('bottle')} transform="translate(768, 502)">
          <rect x="-10" y="-5" width="20" height="10" rx="4" fill="#7dd3fc" stroke="#ffffff" strokeWidth="1.5" />
        </g>

        {/* Collectible Tokens in fallback mode */}
        {!foundSet.has('golden-ticket') && (
          <circle cx="432" cy="368" r="11" fill="#f59e0b" stroke="#fff" strokeWidth="2.5" className="svg-zone" onClick={() => onCollectExhibit('golden-ticket')} />
        )}
        {!foundSet.has('mist-key') && (
          <circle cx="556" cy="242" r="11" fill="#0f766e" stroke="#fff" strokeWidth="2.5" className="svg-zone" onClick={() => onCollectExhibit('mist-key')} />
        )}
        {!foundSet.has('hidden-notebook') && (
          <circle cx="642" cy="336" r="11" fill="#15803d" stroke="#fff" strokeWidth="2.5" className="svg-zone" onClick={() => onCollectExhibit('hidden-notebook')} />
        )}
        {!foundSet.has('mini-camera') && (
          <circle cx="696" cy="458" r="11" fill="#0284c7" stroke="#fff" strokeWidth="2.5" className="svg-zone" onClick={() => onCollectExhibit('mini-camera')} />
        )}
        {!foundSet.has('flashlight-2024') && (
          <circle cx="275" cy="462" r="11" fill="#b91c1c" stroke="#fff" strokeWidth="2.5" className="svg-zone" onClick={() => onCollectExhibit('flashlight-2024')} />
        )}

        {/* Crisp clickable map labels */}
        {ISLAND_ZONES.map((zone) => {
          const pin = pins[zone.id];
          if (!pin) return null;
          const isActive = highlightedZoneId === zone.id;
          return (
            <g
              key={zone.id}
              className={`svg-pin ${isActive ? 'is-active' : ''}`}
              transform={`translate(${pin.x}, ${pin.y})`}
              onMouseEnter={() => onHoverZone(zone.id)}
              onMouseLeave={() => onHoverZone(null)}
              onClick={() => onSelectZone(zone.id)}
            >
              {isActive ? (
                <ellipse cx="0" cy="-12" rx="76" ry="22" fill="none" stroke={zone.accent} strokeWidth="3.5" opacity="0.9" className="svg-pin-pulse" />
              ) : null}
              <rect x="-66" y="-26" width="132" height="28" rx="14" fill={isActive ? zone.accent : '#182924'} opacity="0.92" />
              <text x="0" y="-8" textAnchor="middle" fill="#fffdf7" fontSize="13" fontWeight="700">
                {zone.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
