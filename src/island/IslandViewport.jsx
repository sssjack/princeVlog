import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Compass,
  Layers,
  Lock,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DAODAO_LINES,
  DAY_PERIODS,
  DAY_PERIOD_ORDER,
  ISLAND_ZONES,
  detectLocalDayPeriod,
  getZoneById,
  playIslandChime,
} from './config.js';
import { IslandFallback } from './IslandFallback.jsx';
import { getReadArticleCount, useTreasureGame } from './treasure.js';

function detectWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

const PERIOD_ICONS = {
  morning: Sunrise,
  afternoon: Sun,
  dusk: Sunset,
  night: Moon,
};

export const IslandViewport = forwardRef(function IslandViewport({
  onEnterZone,
  onOpenCodex,
  onOpenTicket,
  onOpenTimeMachine,
  soundEnabled,
  onToggleSound,
  onLogoEgg,
  onBroadcast,
  onHeroVisibilityChange,
  highlightedZoneId = null,
  hasUnseenTicket = false,
  periodId: controlledPeriodId,
  onPeriodChange,
  stats,
  styleSwitcherSlot,
}, ref) {
  const stageRef = useRef(null);
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const logoClicksRef = useRef({ count: 0, timer: 0 });
  const bubbleTimerRef = useRef(0);
  const lastBubbleAtRef = useRef(0);
  const lastLineIdxRef = useRef(-1);

  const webglSupported = useMemo(() => (typeof window !== 'undefined' ? detectWebGL() : false), []);
  const [mode, setMode] = useState(webglSupported ? '3d' : '2d');
  const [sceneReady, setSceneReady] = useState(!webglSupported);
  const [sceneError, setSceneError] = useState(false);
  const [localPeriodId, setLocalPeriodId] = useState(() => detectLocalDayPeriod());
  const periodId = controlledPeriodId || localPeriodId;
  const setPeriodId = useCallback((next) => {
    setLocalPeriodId(next);
    onPeriodChange?.(next);
  }, [onPeriodChange]);
  const [hoveredZoneId, setHoveredZoneId] = useState(null);
  const [previewedZoneId, setPreviewedZoneId] = useState(null);
  const [clock, setClock] = useState(() => new Date());
  const [bubble, setBubble] = useState('');

  const treasure = useTreasureGame();
  const soundRef = useRef(soundEnabled);
  soundRef.current = soundEnabled;
  const unlockedRef = useRef(treasure.unlocked);
  unlockedRef.current = treasure.unlocked;

  const showBubble = useCallback((text, { force = false, duration = 6200 } = {}) => {
    const now = Date.now();
    if (!force && now - lastBubbleAtRef.current < 1600) return;
    lastBubbleAtRef.current = now;
    setBubble(text);
    window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setBubble(''), duration);
  }, []);

  useImperativeHandle(ref, () => ({
    previewZone(zoneId) {
      const zone = getZoneById(zoneId);
      if (!zone) return;
      setPreviewedZoneId(zoneId);
      sceneRef.current?.previewZone(zoneId);
      const patrolLine = DAODAO_LINES.patrol?.[zoneId];
      if (patrolLine) showBubble(patrolLine, { force: true, duration: 5200 });
    },
    focusTimeLighthouse() {
      setPreviewedZoneId(null);
      sceneRef.current?.focusTimeLighthouse();
    },
    setHighlightedZone(zoneId) {
      sceneRef.current?.setHighlightedZone(zoneId);
    },
    resetView() {
      setPreviewedZoneId(null);
      sceneRef.current?.resetView();
    },
    celebrate() {
      sceneRef.current?.celebrate();
      showBubble(DAODAO_LINES.celebrate, { force: true, duration: 9000 });
    },
  }), [showBubble]);

  // Pause WebGL loop & report visibility when .island-stage scrolls out of view
  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        sceneRef.current?.setPaused(!visible);
        onHeroVisibilityChange?.(visible);
      },
      { threshold: 0.08 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onHeroVisibilityChange]);

  // Live clock (updates every 30s)
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Initial welcome greeting from Daodao
  useEffect(() => {
    const readCount = getReadArticleCount();
    const timer = window.setTimeout(() => {
      if (readCount >= 3) {
        showBubble(DAODAO_LINES.readingNudge(readCount), { force: true, duration: 7500 });
      } else {
        showBubble(DAODAO_LINES.welcome[0], { force: true, duration: 7000 });
      }
    }, 900);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(bubbleTimerRef.current);
    };
  }, [showBubble]);

  const handleSelectZone = useCallback(
    (zoneId) => {
      const zone = getZoneById(zoneId);
      if (!zone) return;
      if (zone.id === 'mist' && !unlockedRef.current) {
        playIslandChime('locked', soundRef.current);
        sceneRef.current?.triggerMascot('surprise', 1.8);
        showBubble(DAODAO_LINES.lockedMist, { force: true, duration: 6800 });
        return;
      }
      playIslandChime('tap', soundRef.current);
      setPreviewedZoneId(null);
      sceneRef.current?.focusZone(zone.id);
      window.setTimeout(() => {
        onEnterZone?.(zone);
      }, mode === '3d' ? 520 : 120);
    },
    [mode, onEnterZone, showBubble]
  );

  const handleCollect = useCallback(
    (exhibitId) => {
      const res = treasure.collect(exhibitId);
      if (!res.added || !res.exhibit) return;
      if (res.unlockedNow) {
        playIslandChime('unlock', soundRef.current);
        sceneRef.current?.celebrate();
        showBubble(DAODAO_LINES.celebrate, { force: true, duration: 9000 });
      } else {
        playIslandChime('collect', soundRef.current);
        showBubble(`发现失踪展品「${res.exhibit.name}」！已收入图鉴（${res.count}/${treasure.total}）`, {
          force: true,
          duration: 6200,
        });
      }
    },
    [showBubble, treasure]
  );

  const handleMascotClick = useCallback((info) => {
    playIslandChime('tap', soundRef.current);
    if (info?.wokeUp) {
      showBubble(DAODAO_LINES.wakeUp, { force: true, duration: 5500 });
      return;
    }
    const pool = DAODAO_LINES.random;
    let nextIdx = Math.floor(Math.random() * pool.length);
    if (nextIdx === lastLineIdxRef.current && pool.length > 1) {
      nextIdx = (nextIdx + 1) % pool.length;
    }
    lastLineIdxRef.current = nextIdx;
    showBubble(pool[nextIdx], { force: true });
  }, [showBubble]);

  const handleEggClick = useCallback(
    (eggId) => {
      playIslandChime(eggId === 'clock' ? 'clock' : 'egg', soundRef.current);
      treasure.recordEgg(eggId);
      if (eggId === 'bottle') {
        const pool = DAODAO_LINES.bottleEgg;
        showBubble(pool[Math.floor(Math.random() * pool.length)], { force: true, duration: 7500 });
      } else if (eggId === 'balloon') {
        showBubble(DAODAO_LINES.balloonEgg, { force: true, duration: 5500 });
      } else if (eggId === 'clock') {
        showBubble(DAODAO_LINES.clockEgg, { force: true, duration: 6000 });
      } else if (eggId === 'ferris') {
        showBubble(DAODAO_LINES.ferrisEgg, { force: true, duration: 5500 });
      } else if (eggId === 'notice') {
        showBubble(DAODAO_LINES.noticeEgg, { force: true, duration: 4800 });
        onBroadcast?.();
      }
    },
    [onBroadcast, showBubble, treasure]
  );

  // Lazy-load Three.js scene
  useEffect(() => {
    if (mode !== '3d' || !webglSupported || sceneError) return undefined;
    const container = mountRef.current;
    if (!container) return undefined;
    let alive = true;
    setSceneReady(false);

    import('./IslandScene.js')
      .then(({ createIslandScene }) => {
        if (!alive) return;
        try {
          const instance = createIslandScene(container, {
            initialPeriodId: periodId,
            initialFound: treasure.found,
            onHoverZone: (id) => {
              setHoveredZoneId(id);
              if (id) playIslandChime('hover', soundRef.current);
            },
            onSelectZone: (id) => handleSelectZone(id),
            onCollectExhibit: (id) => handleCollect(id),
            onMascotClick: (info) => handleMascotClick(info),
            onEggClick: (id) => handleEggClick(id),
          });
          sceneRef.current = instance;
          setSceneReady(true);
        } catch {
          setSceneError(true);
          setMode('2d');
          setSceneReady(true);
        }
      })
      .catch(() => {
        if (!alive) return;
        setSceneError(true);
        setMode('2d');
        setSceneReady(true);
      });

    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [mode, webglSupported, sceneError]);

  // Sync period & found collectibles into live Three.js scene
  useEffect(() => {
    sceneRef.current?.setPeriod(periodId);
  }, [periodId]);

  useEffect(() => {
    sceneRef.current?.setFound(treasure.found);
  }, [treasure.found]);

  useEffect(() => {
    sceneRef.current?.setHighlightedZone(previewedZoneId || highlightedZoneId || hoveredZoneId);
  }, [previewedZoneId, highlightedZoneId, hoveredZoneId]);

  function handleLogoClick() {
    setPreviewedZoneId(null);
    sceneRef.current?.resetView();
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
    const ref = logoClicksRef.current;
    ref.count += 1;
    window.clearTimeout(ref.timer);
    if (ref.count >= 5) {
      ref.count = 0;
      playIslandChime('egg', soundEnabled);
      treasure.recordEgg('logo-5x');
      sceneRef.current?.celebrate();
      showBubble(DAODAO_LINES.logoEgg, { force: true, duration: 7000 });
      onLogoEgg?.();
      return;
    }
    ref.timer = window.setTimeout(() => {
      ref.count = 0;
    }, 1400);
  }

  function handleRandomExplore() {
    const openZones = ISLAND_ZONES.filter((z) => z.id !== 'mist' && z.id !== 'dock');
    const chosen = openZones[Math.floor(Math.random() * openZones.length)];
    if (!chosen) return;
    showBubble(`出发！今天带去「${chosen.name}」逛逛——${chosen.shortDesc}`, { force: true, duration: 3500 });
    handleSelectZone(chosen.id);
  }

  const hoveredZone = hoveredZoneId ? getZoneById(hoveredZoneId) : null;
  const previewedZone = previewedZoneId ? getZoneById(previewedZoneId) : null;
  const period = DAY_PERIODS[periodId] || DAY_PERIODS.afternoon;
  const dateStr = `${clock.getFullYear()}.${String(clock.getMonth() + 1).padStart(2, '0')}.${String(clock.getDate()).padStart(2, '0')}`;
  const timeStr = `${String(clock.getHours()).padStart(2, '0')}:${String(clock.getMinutes()).padStart(2, '0')}`;

  return (
    <section
      ref={stageRef}
      className={`island-stage ${period.isDark ? 'is-night' : ''}`}
      aria-label="人生群岛 3D 交互地图"
    >
      {/* 3D WebGL or 2.5D Fallback Canvas */}
      <div className="island-canvas-wrap">
        {mode === '3d' && webglSupported && !sceneError ? (
          <div ref={mountRef} className="island-webgl-mount" />
        ) : (
          <IslandFallback
            periodId={periodId}
            unlocked={treasure.unlocked}
            found={treasure.found}
            highlightedZoneId={previewedZoneId || highlightedZoneId || hoveredZoneId}
            onHoverZone={setHoveredZoneId}
            onSelectZone={handleSelectZone}
            onCollectExhibit={handleCollect}
            onMascotClick={() => handleMascotClick({ wokeUp: false })}
            onEggClick={handleEggClick}
          />
        )}
        {!sceneReady && mode === '3d' ? (
          <div className="island-loading" role="status">
            <Compass size={28} className="island-spin" />
            <strong>正在唤醒人生群岛…</strong>
            <span>加载 3D 地形、灯塔光束与馆长岛岛</span>
            <button
              type="button"
              className="island-loading-switch"
              onClick={() => {
                setMode('2d');
                setSceneReady(true);
              }}
            >
              先看 2.5D 地图
            </button>
          </div>
        ) : null}
      </div>

      {/* Top HUD Bar */}
      <div className="island-hud-top">
        <button type="button" className="island-logo-btn" onClick={handleLogoClick} title="返回全景视角（连点 5 次有彩蛋）">
          <span className="island-logo-seal">ML</span>
          <span className="island-logo-text">
            <strong>Museum of My Life</strong>
            <span>人生群岛</span>
            <small>An island of memories.</small>
          </span>
        </button>

        <div className="island-hud-welcome">
          <p>
            <strong>欢迎来到我的小岛。</strong>
            这里收藏了一些思想、经历、照片，以及一些当时觉得很重要、现在想起来又有点好笑的事情。
          </p>
        </div>

        <div className="island-hud-controls">
          <div className="island-clock-pill" aria-label="当前日期与时间">
            <span>{dateStr}</span>
            <strong>{timeStr}</strong>
          </div>

          <div className="island-period-group" role="group" aria-label="切换岛屿昼夜时间">
            {DAY_PERIOD_ORDER.map((id) => {
              const p = DAY_PERIODS[id];
              const Icon = PERIOD_ICONS[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={periodId === id ? 'active' : ''}
                  aria-label={`${p.label}模式`}
                  aria-pressed={periodId === id}
                  title={p.label}
                  onClick={() => setPeriodId(id)}
                >
                  <Icon size={14} />
                  <span>{p.short}</span>
                </button>
              );
            })}
          </div>

          <button type="button" className="island-hud-btn has-dot-wrap" onClick={onOpenTicket} aria-label="查看今日参观门票">
            <Ticket size={15} />
            <span>门票</span>
            {hasUnseenTicket ? <i className="unseen-dot" aria-hidden="true" /> : null}
          </button>

          <button
            type="button"
            className="island-hud-btn icon-only"
            onClick={onToggleSound}
            aria-label={soundEnabled ? '关闭音效' : '开启音效'}
            title={soundEnabled ? '静音' : '开启轻音效'}
          >
            {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>

          {webglSupported && !sceneError ? (
            <button
              type="button"
              className="island-hud-btn"
              onClick={() => setMode((m) => (m === '3d' ? '2d' : '3d'))}
              aria-label="切换 3D 与 2.5D 地图"
              title="切换 3D / 轻量 2.5D 地图"
            >
              <Layers size={14} />
              <span>{mode === '3d' ? '2.5D' : '3D'}</span>
            </button>
          ) : null}

          {styleSwitcherSlot}
        </div>
      </div>

      {/* Preview Zone Card (when located from below directory / minimap) */}
      {previewedZone ? (
        <aside className="island-preview-card" style={{ '--zone-accent': previewedZone.accent }} role="region" aria-label={`已定位到${previewedZone.name}`}>
          <div className="island-preview-head">
            <span>
              {previewedZone.id === 'mist' && !treasure.unlocked ? <Lock size={12} /> : <Compass size={12} />}
              已定位 · {previewedZone.code}
            </span>
            <button
              type="button"
              className="island-preview-close"
              aria-label="关闭展区预览"
              onClick={() => {
                setPreviewedZoneId(null);
                sceneRef.current?.resetView();
              }}
            >
              <X size={13} />
            </button>
          </div>
          <h3>「{previewedZone.name}」</h3>
          <p>
            {previewedZone.id === 'mist' && !treasure.unlocked
              ? `西侧木桥尚未放下 · 已找到 ${treasure.count}/${treasure.total} 件失踪展品。`
              : previewedZone.shortDesc}
          </p>
          <div className="island-preview-actions">
            {previewedZone.id === 'mist' && !treasure.unlocked ? (
              <button
                type="button"
                className="island-preview-enter"
                onClick={() => {
                  setPreviewedZoneId(null);
                  onOpenCodex?.();
                }}
              >
                <Sparkles size={14} /> 查看寻宝线索
              </button>
            ) : (
              <button
                type="button"
                className="island-preview-enter"
                onClick={() => handleSelectZone(previewedZone.id)}
              >
                进入展区 <ArrowRight size={14} />
              </button>
            )}
            <button
              type="button"
              className="island-preview-reset"
              onClick={() => {
                setPreviewedZoneId(null);
                sceneRef.current?.resetView();
              }}
            >
              <RotateCcw size={13} /> 返回全景
            </button>
          </div>
        </aside>
      ) : null}

      {/* Hover Zone Floating Tooltip */}
      {hoveredZone && !previewedZone ? (
        <aside className="island-zone-tooltip" style={{ '--zone-accent': hoveredZone.accent }} aria-live="polite">
          <span className="tooltip-code">
            {hoveredZone.id === 'mist' && !treasure.unlocked ? <Lock size={12} /> : <Compass size={12} />}
            {hoveredZone.code} · {hoveredZone.enName}
          </span>
          <h3>「{hoveredZone.name}」</h3>
          <p>
            {hoveredZone.id === 'mist' && !treasure.unlocked
              ? `尚未解锁 · 已找到 ${treasure.count}/${treasure.total} 件失踪展品`
              : hoveredZone.shortDesc}
          </p>
          <small>{hoveredZone.id === 'mist' && !treasure.unlocked ? '点击查看解锁提示' : '点击进入展区 →'}</small>
        </aside>
      ) : null}

      {/* Daodao Mascot Speech Bubble */}
      {bubble ? (
        <div className="daodao-bubble" role="status" aria-live="polite">
          <span className="daodao-avatar-dot" aria-hidden="true">獭</span>
          <div className="daodao-bubble-body">
            <strong>馆长 · 岛岛</strong>
            <p>{bubble}</p>
          </div>
          <button type="button" className="daodao-bubble-close" aria-label="关闭对话" onClick={() => setBubble('')}>
            <X size={13} />
          </button>
        </div>
      ) : null}

      {/* Right-side compact camera controls (3D only) */}
      {mode === '3d' && webglSupported && !sceneError ? (
        <div className="island-cam-controls" aria-label="地图视角控制">
          <button type="button" aria-label="放大地图" onClick={() => sceneRef.current?.adjustZoom(0.22)}>
            <Plus size={15} />
          </button>
          <button type="button" aria-label="缩小地图" onClick={() => sceneRef.current?.adjustZoom(-0.22)}>
            <Minus size={15} />
          </button>
          <button type="button" aria-label="重置岛屿视角" title="返回全景" onClick={() => { setPreviewedZoneId(null); sceneRef.current?.resetView(); }}>
            <RotateCcw size={14} />
          </button>
        </div>
      ) : null}

      {/* Bottom HUD Bar */}
      <div className="island-hud-bottom">
        <div className="island-quick-zones" aria-label="快速前往展区">
          {ISLAND_ZONES.map((z) => {
            const locked = z.id === 'mist' && !treasure.unlocked;
            return (
              <button
                key={z.id}
                type="button"
                className={`island-zone-chip ${hoveredZoneId === z.id ? 'is-hover' : ''} ${locked ? 'is-locked' : ''}`}
                style={{ '--chip-accent': z.accent }}
                onMouseEnter={() => setHoveredZoneId(z.id)}
                onMouseLeave={() => setHoveredZoneId(null)}
                onClick={() => handleSelectZone(z.id)}
              >
                <i className="chip-dot" aria-hidden="true" />
                <span>{z.name}</span>
                {locked ? <Lock size={11} /> : null}
              </button>
            );
          })}
        </div>

        <div className="island-bottom-bar">
          <span className="island-hint">「点击岛屿上的物品，开始探索。」</span>

          <div className="island-bottom-actions">
            <button type="button" className="island-progress-btn" onClick={onOpenCodex}>
              <Sparkles size={14} />
              <span>
                发现展品 <strong>{treasure.count}/{treasure.total}</strong>
              </span>
            </button>

            {onOpenTimeMachine ? (
              <button type="button" className="island-tm-btn" onClick={onOpenTimeMachine}>
                <Clock size={14} />
                <span>时间机器</span>
              </button>
            ) : null}

            <button type="button" className="island-random-btn" onClick={handleRandomExplore}>
              <Shuffle size={14} />
              <span>带我随便逛逛</span>
            </button>

            <a href="#museum-hall" className="island-scroll-btn" onClick={(e) => {
              e.preventDefault();
              document.getElementById('museum-hall')?.scrollIntoView({ behavior: 'smooth' });
            }}>
              <span>展馆目录</span>
              <ChevronDown size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
});
