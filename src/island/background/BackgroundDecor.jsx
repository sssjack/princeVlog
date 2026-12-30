import React, { useImperativeHandle, useRef, useState } from 'react';
import { playIslandChime } from '../config.js';
import { ATLAS_EGG_MESSAGES } from './atlasConfig.js';

/**
 * Layer 5: Dynamic scroll-drawn exploration route, restrained ambient motes,
 * and subtle clickable margin Easter eggs (pointer-events: auto ONLY on the tiny buttons).
 */
export function BackgroundDecor({
  pageTheme = 'home',
  quiet = false,
  routeRef,
}) {
  const routeLength = 920;
  const path = useRef(null);
  const [stop, setStop] = useState(0);
  useImperativeHandle(routeRef, () => progress => {
    if (!path.current) return;
    path.current.style.strokeDashoffset = String(routeLength * (1 - Math.max(0.08, progress)));
    setStop(progress > 0.92 ? 3 : progress > 0.66 ? 2 : progress > 0.32 ? 1 : 0);
  }, []);
  if (quiet) return null;

  return (
    <div className={`atlas-layer atlas-decor is-${pageTheme}`} aria-hidden="true">
      {/* Scroll-drawn dashed exploration route along far right margin (desktop >= 1200px) */}
      <svg
        className="atlas-route-svg"
        viewBox="0 0 120 900"
        preserveAspectRatio="none"
      >
        <path
          className="atlas-route-ghost"
          d="M62 40 C26 140, 96 220, 56 330 C22 426, 94 520, 58 630 C32 720, 86 790, 54 865"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="4 8"
        />
        <path
          className="atlas-route-active"
          d="M62 40 C26 140, 96 220, 56 330 C22 426, 94 520, 58 630 C32 720, 86 790, 54 865"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray={routeLength}
          ref={path}
        />
        <circle cx="62" cy="40" r="3" fill="var(--accent)" opacity="0.55" />
        <circle cx="56" cy="330" r="2.6" fill="currentColor" opacity={stop >= 1 ? 0.6 : 0.2} />
        <circle cx="58" cy="630" r="2.6" fill="currentColor" opacity={stop >= 2 ? 0.6 : 0.2} />
        <circle cx="54" cy="865" r="3.2" fill="var(--accent)" opacity={stop >= 3 ? 0.8 : 0.2} />
      </svg>

      {/* Restrained floating sunlight motes (6 slow particles, edge-weighted) */}
      <div className="atlas-motes">
        <i className="atlas-mote m1" />
        <i className="atlas-mote m2" />
        <i className="atlas-mote m3" />
        <i className="atlas-mote m4" />
        <i className="atlas-mote m5" />
        <i className="atlas-mote m6" />
      </div>
    </div>
  );
}

export function AtlasMarginEggs({
  pageTheme = 'home',
  quiet = false,
  soundEnabled = false,
  onNotify,
  onRecordEgg,
}) {
  const [popped, setPopped] = useState({});
  if (quiet) return null;

  function triggerEgg(eggId) {
    setPopped((prev) => ({ ...prev, [eggId]: true }));
    window.setTimeout(() => {
      setPopped((prev) => ({ ...prev, [eggId]: false }));
    }, 850);
    playIslandChime('egg', soundEnabled);
    onRecordEgg?.(eggId);
    const msg = ATLAS_EGG_MESSAGES[eggId];
    if (msg) onNotify?.(msg, 5200);
  }

  return (
    <div className={`atlas-egg-layer is-${pageTheme}`}>
      {(pageTheme === 'home' || pageTheme === 'about') ? (
        <button
          type="button"
          className={`atlas-egg-spot egg-islet ${popped['atlas-islet'] ? 'is-popped' : ''}`}
          aria-label="背景彩蛋：等高线里的小岛"
          title="发现等高线里的一座袖珍小岛"
          onClick={() => triggerEgg('atlas-islet')}
        >
          <svg viewBox="0 0 36 24" width="32" height="22" aria-hidden="true">
            <ellipse cx="18" cy="14" rx="14" ry="7" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <ellipse cx="18" cy="13" rx="8" ry="4" fill="currentColor" opacity="0.22" />
            <path d="M18 11 L18 5 L21 9 Z" fill="currentColor" opacity="0.65" />
          </svg>
        </button>
      ) : null}

      {(pageTheme === 'gallery' || pageTheme === 'bazaar') ? (
        <button
          type="button"
          className={`atlas-egg-spot egg-fish ${popped['atlas-fish'] ? 'is-popped' : ''}`}
          aria-label="背景彩蛋：页边小鱼"
          title="点一下这条在页边打盹的小鱼"
          onClick={() => triggerEgg('atlas-fish')}
        >
          <svg viewBox="0 0 36 22" width="32" height="20" aria-hidden="true">
            <path d="M6 11 Q16 3 26 11 Q16 19 6 11 Z" fill="none" stroke="currentColor" strokeWidth="1.3" />
            <path d="M26 11 L33 6 L33 16 Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="12" cy="10" r="1.4" fill="currentColor" />
          </svg>
        </button>
      ) : null}

      {(pageTheme === 'articles' || pageTheme === 'years') ? (
        <button
          type="button"
          className={`atlas-egg-spot egg-paw ${popped['atlas-paw'] ? 'is-popped' : ''}`}
          aria-label="背景彩蛋：岛岛的爪印"
          title="坐标旁藏着一枚岛岛的爪印"
          onClick={() => triggerEgg('atlas-paw')}
        >
          <svg viewBox="0 0 28 28" width="24" height="24" aria-hidden="true">
            <ellipse cx="14" cy="17" rx="6" ry="4.5" fill="currentColor" opacity="0.55" />
            <circle cx="8" cy="10.5" r="2.2" fill="currentColor" opacity="0.55" />
            <circle cx="14" cy="8.5" r="2.2" fill="currentColor" opacity="0.55" />
            <circle cx="20" cy="10.5" r="2.2" fill="currentColor" opacity="0.55" />
          </svg>
        </button>
      ) : null}

      {pageTheme === 'years' ? (
        <button
          type="button"
          className={`atlas-egg-spot egg-compass ${popped['atlas-compass'] ? 'is-popped' : ''}`}
          aria-label="背景彩蛋：星轨罗盘"
          title="拨动一下时间星轨罗盘"
          onClick={() => triggerEgg('atlas-compass')}
        >
          <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
            <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 3" />
            <polygon points="16,5 19,16 16,13 13,16" fill="currentColor" opacity="0.7" />
            <polygon points="16,27 18.5,16 16,19 13.5,16" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
        </button>
      ) : null}
    </div>
  );
}
