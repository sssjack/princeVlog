import React, { useEffect, useMemo, useRef } from 'react';
import { resolveAtlasContext } from './atlasConfig.js';
import { AmbientLighting } from './AmbientLighting.jsx';
import { PaperTexture } from './PaperTexture.jsx';
import { MapTexture } from './MapTexture.jsx';
import { AtlasMarginEggs, BackgroundDecor } from './BackgroundDecor.jsx';
import './atlas.css';

/**
 * GlobalBackground — Museum of My Life V4.0 "Living Atlas" 5-layer backdrop system.
 * Layer 1: Warm base paper tone (inherited from .public-shell)
 * Layer 2: AmbientLighting (soft corner washes + slow cursor light)
 * Layer 3: PaperTexture (procedural archival paper grain + fibers)
 * Layer 4: MapTexture (route-specific hand-drawn SVG atlas art)
 * Layer 5: BackgroundDecor (scroll-drawn dashed route, slow motes, subtle margin eggs)
 */
export function GlobalBackground({
  path = '/',
  periodId = 'afternoon',
  scrollProgress = 0,
  soundEnabled = false,
  onNotify,
  onRecordEgg,
}) {
  const rootRef = useRef(null);
  const ctx = useMemo(() => resolveAtlasContext(path), [path]);

  // Subtle RAF-throttled desktop mouse parallax (tiny amplitude; disabled on touch, quiet reading & reduced motion)
  useEffect(() => {
    const node = rootRef.current;
    if (!node || ctx.quiet) return undefined;
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    if (reduced || coarse) return undefined;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let pointerPctX = 50;
    let pointerPctY = 35;

    const tick = () => {
      rafId = 0;
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      node.style.setProperty('--atlas-px', `${(curX * 9).toFixed(2)}px`);
      node.style.setProperty('--atlas-py', `${(curY * 7).toFixed(2)}px`);
      node.style.setProperty('--atlas-mx', `${pointerPctX.toFixed(1)}%`);
      node.style.setProperty('--atlas-my', `${pointerPctY.toFixed(1)}%`);
      if (Math.abs(targetX - curX) > 0.004 || Math.abs(targetY - curY) > 0.004) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMove = (e) => {
      const w = Math.max(1, window.innerWidth || 1);
      const h = Math.max(1, window.innerHeight || 1);
      targetX = (e.clientX / w - 0.5) * 2;
      targetY = (e.clientY / h - 0.5) * 2;
      pointerPctX = (e.clientX / w) * 100;
      pointerPctY = (e.clientY / h) * 100;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [ctx.quiet]);

  return (
    <>
      <div
        ref={rootRef}
        className={`living-atlas-bg atlas-theme-${ctx.pageTheme} atlas-period-${periodId}`}
        data-atlas-page={ctx.pageTheme}
        data-atlas-period={periodId}
      >
        <AmbientLighting quiet={ctx.quiet} yearAccent={ctx.yearAccent} />
        <PaperTexture quiet={ctx.quiet} />
        <MapTexture pageTheme={ctx.pageTheme} code={ctx.code} yearWatermark={ctx.yearWatermark} />
        <BackgroundDecor
          pageTheme={ctx.pageTheme}
          quiet={ctx.quiet}
          scrollProgress={scrollProgress}
        />
      </div>
      <AtlasMarginEggs
        pageTheme={ctx.pageTheme}
        quiet={ctx.quiet}
        soundEnabled={soundEnabled}
        onNotify={onNotify}
        onRecordEgg={onRecordEgg}
      />
    </>
  );
}
