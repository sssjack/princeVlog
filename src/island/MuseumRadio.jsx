import React, { useEffect, useState } from 'react';
import { Pause, Play, Radio, SkipForward } from 'lucide-react';
import { RADIO_BROADCASTS } from './config.js';

/**
 * Quiet, humorous museum broadcast ticker placed in the homepage exhibition hall.
 * Auto-rotates calmly every 14s, pauses on hover, and respects prefers-reduced-motion.
 */
export function MuseumRadio({ externalIndex = null, onBroadcastChange, broadcasts = null }) {
  const lines = Array.isArray(broadcasts) && broadcasts.length > 0 ? broadcasts : RADIO_BROADCASTS;
  const [idx, setIdx] = useState(() => new Date().getDate() % lines.length);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    if (typeof externalIndex === 'number' && externalIndex >= 0) {
      setIdx(externalIndex % lines.length);
    }
  }, [externalIndex, lines.length]);

  useEffect(() => {
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (paused || hovering || reduced) return undefined;
    const timer = window.setInterval(() => {
      setIdx((prev) => {
        const next = (prev + 1) % lines.length;
        onBroadcastChange?.(next);
        return next;
      });
    }, 14000);
    return () => window.clearInterval(timer);
  }, [paused, hovering, onBroadcastChange, lines.length]);

  function nextLine() {
    setIdx((prev) => {
      const next = (prev + 1) % lines.length;
      onBroadcastChange?.(next);
      return next;
    });
  }

  const activeIdx = idx % lines.length;

  return (
    <div
      className="museum-radio-bar"
      role="region"
      aria-label="博物馆广播"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
    >
      <span className="museum-radio-badge">
        <Radio size={14} className={paused ? '' : 'radio-pulse'} />
        <strong>馆内广播</strong>
        <small>FM {String(activeIdx + 1).padStart(2, '0')}</small>
      </span>
      <p key={activeIdx} className="museum-radio-text" aria-live="polite">
        {lines[activeIdx]}
      </p>
      <div className="museum-radio-actions">
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? '继续广播轮播' : '暂停广播轮播'}
          title={paused ? '继续' : '暂停'}
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
        </button>
        <button
          type="button"
          onClick={nextLine}
          aria-label="切换下一条馆内广播"
          title="下一条（Shift + R）"
        >
          <SkipForward size={13} />
          <span>下一条</span>
        </button>
      </div>
    </div>
  );
}
