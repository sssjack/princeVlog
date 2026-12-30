import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ArrowRight, ChevronDown, Clock, Compass, Layers, Lock, Map, Minus,
  Moon, Plus, RotateCcw, Shuffle, SlidersHorizontal, Sparkles,
  Sun, Sunrise, Sunset, Volume2, VolumeX, X,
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
import { featuredRelics } from './RelicReading.jsx';
import { useTreasureGame } from './treasure.js';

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
  initialZone,
  celebrateOnReady,
  onEnterZone,
  onOpenCodex,
  onOpenStory,
  covered = false,
  onOpenTimeMachine,
  soundEnabled,
  onToggleSound,
  onBroadcast,
  onHeroVisibilityChange,
  highlightedZoneId = null,
  periodId: controlledPeriodId,
  onPeriodChange,
}, ref) {
  const stageRef = useRef(null);
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const mapPanel = useRef(null);
  const closeTrigger = useRef(null);
  const travelTimer = useRef(0);
  const [panel, setPanel] = useState('');
  const [storyIndex, setStoryIndex] = useState(0);
  const [foundRelic, setFoundRelic] = useState(null);
  const story = featuredRelics[storyIndex];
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
  const [bubble, setBubble] = useState('');
  const isVisible = useRef(true);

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
    setFoundRelic(null);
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
      setPanel('');
      setPreviewedZoneId(null);
      setHoveredZoneId(null);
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
        isVisible.current = visible;
        sceneRef.current?.setPaused(!visible || live.current.covered);
        onHeroVisibilityChange?.(visible);
      },
      { threshold: 0.08 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [onHeroVisibilityChange]);

  useEffect(() => () => {
    window.clearTimeout(bubbleTimerRef.current);
    window.clearTimeout(travelTimer.current);
  }, []);

  useEffect(() => {
    if (!panel) return undefined;
    const dismiss = event => {
      if (!mapPanel.current?.contains(event.target)) setPanel('');
    };
    const onKey = event => {
      if (event.key === 'Escape') {
        setPanel('');
        closeTrigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', onKey);
    };
  }, [panel]);

  const handleSelectZone = useCallback(
    (zoneId) => {
      const zone = getZoneById(zoneId);
      if (!zone) return;
      window.clearTimeout(travelTimer.current);
      setPanel('');
      if (zone.id === 'lighthouse' && onOpenTimeMachine) {
        setPreviewedZoneId(null);
        sceneRef.current?.resetView();
        playIslandChime('tap', soundRef.current);
        onOpenTimeMachine();
        return;
      }
      if (zone.id === 'mist' && !unlockedRef.current) {
        playIslandChime('locked', soundRef.current);
        sceneRef.current?.triggerMascot('surprise', 1.8);
        showBubble(DAODAO_LINES.lockedMist, { force: true, duration: 6800 });
        return;
      }
      playIslandChime('tap', soundRef.current);
      setPreviewedZoneId(null);
      sceneRef.current?.focusZone(zone.id);
      travelTimer.current = window.setTimeout(() => {
        onEnterZone?.(zone);
      }, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : mode === '3d' ? 520 : 120);
    },
    [mode, onEnterZone, onOpenTimeMachine, showBubble]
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
      setFoundRelic(res.exhibit);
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

  // Keep the current callbacks and preferences when the asynchronous import
  // resolves, without recreating the renderer on every React render.
  const live = useRef(null);
  live.current = { periodId, covered, found: treasure.found, handleSelectZone, handleCollect, handleMascotClick, handleEggClick };

  useEffect(() => {
    sceneRef.current?.setPaused(covered || !isVisible.current);
  }, [covered]);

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
            initialPeriodId: live.current.periodId,
            initialFound: live.current.found,
            onHoverZone: (id) => {
              setHoveredZoneId(id);
              if (id) playIslandChime('hover', soundRef.current);
            },
            onSelectZone: (id) => live.current.handleSelectZone(id),
            onCollectExhibit: (id) => live.current.handleCollect(id),
            onMascotClick: (info) => live.current.handleMascotClick(info),
            onEggClick: (id) => live.current.handleEggClick(id),
          });
          sceneRef.current = instance;
          instance.setPaused(!isVisible.current || live.current.covered);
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

  function togglePanel(event, id) {
    closeTrigger.current = event.currentTarget;
    if (panel !== id && mapPanel.current.getBoundingClientRect().top < 495) {
      stageRef.current.scrollIntoView({ block: 'end', behavior: 'instant' });
    }
    setPanel(current => current === id ? '' : id);
    setBubble('');
  }

  function resetView() {
    setPreviewedZoneId(null);
    setHoveredZoneId(null);
    sceneRef.current?.resetView();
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
  const arrivalHandled = useRef(false);
  useEffect(() => {
    if (!sceneReady || arrivalHandled.current) return;
    arrivalHandled.current = true;
    if (initialZone && getZoneById(initialZone)) {
      setPreviewedZoneId(initialZone);
      sceneRef.current?.previewZone(initialZone);
    }
    if (celebrateOnReady) {
      sceneRef.current?.celebrate();
      showBubble(DAODAO_LINES.celebrate, { force: true, duration: 9000 });
    }
  }, [initialZone, celebrateOnReady, sceneReady, showBubble]);
  const period = DAY_PERIODS[periodId] || DAY_PERIODS.afternoon;
  const PeriodIcon = PERIOD_ICONS[period.id];
  const useThree = mode === '3d' && webglSupported && !sceneError;

  return (
    <section
      ref={stageRef}
      className={`island-stage ${period.isDark ? 'is-night' : ''}`}
      aria-label={useThree ? '人生群岛 3D 交互地图' : '人生群岛轻量地图'}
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
            highlightedZoneId={previewedZoneId || hoveredZoneId}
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

      {!previewedZone && (
        <aside className="island-story-note" aria-label="岛岛的导览">
          <div className="island-note-heading">
            <span>{getZoneById(story.item.zoneId)?.name}　/　{story.year}</span>
            <span>{String(storyIndex + 1).padStart(2, '0')} / {String(featuredRelics.length).padStart(2, '0')}</span>
          </div>
          <div key={story.item.id} className="island-note-copy" aria-live="polite">
            <h2>{story.title}</h2>
            <p>{story.intro}</p>
          </div>
          <div className="island-note-actions">
            <button type="button" onClick={() => onOpenStory?.(story.item)}>{story.action} <ArrowRight size={19} /></button>
            <button type="button" onClick={() => setStoryIndex(i => (i + 1) % featuredRelics.length)}>换一件</button>
          </div>
        </aside>
      )}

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
                {previewedZone.id === 'lighthouse' ? '拨动年份' : '进入展区'} <ArrowRight size={14} />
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

      {useThree && hoveredZone && !previewedZone && !panel && !bubble ? (
        <div className="island-hover-label" aria-live="polite">
          {hoveredZone.id === 'mist' && !treasure.unlocked ? <Lock size={15} /> : <Compass size={15} />}
          {hoveredZone.name} <ArrowRight size={14} />
        </div>
      ) : null}

      {/* Daodao Mascot Speech Bubble */}
      {bubble ? (
        <div className="daodao-bubble" role="status" aria-live="polite">
          <span className="daodao-avatar-dot" aria-hidden="true">獭</span>
          <div className="daodao-bubble-body">
            <strong>馆长 · 岛岛</strong>
            <p>{bubble}</p>
            {foundRelic && <button type="button" className="read-find" onClick={() => {
              setBubble('');
              onOpenStory?.(foundRelic);
            }}>读展品故事 <ArrowRight size={14} /></button>}
          </div>
          <button type="button" className="daodao-bubble-close" aria-label="关闭对话" onClick={() => setBubble('')}>
            <X size={13} />
          </button>
        </div>
      ) : null}

      <a className="island-down" href="#museum-hall" onClick={event => {
        event.preventDefault();
        document.getElementById('museum-hall')?.scrollIntoView({
          behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }}>本期特展 <ChevronDown size={17} /></a>

      <div className="map-dock" ref={mapPanel}>
        <button type="button" aria-label="地图设置" title="地图设置" aria-expanded={panel === 'settings'}
          onClick={event => togglePanel(event, 'settings')}>
          <SlidersHorizontal size={18} />
        </button>
        <button type="button" aria-label="时间机器" onClick={() => { setPanel(''); onOpenTimeMachine?.(); }}>
          <Clock size={18} /><span>时间机器</span>
        </button>
        <button type="button" aria-expanded={panel === 'directory'} onClick={event => togglePanel(event, 'directory')}>
          <Map size={19} /> 展馆目录
        </button>

        {panel && (
          <div className="map-sheet" role="group" aria-label={panel === 'settings' ? '调整地图' : '展馆目录'}>
            <div className="map-sheet-title">
              {panel === 'settings' ? <><PeriodIcon size={18} /> 岛上时光</> : <><Compass size={18} /> 展馆目录</>}
              <button type="button" aria-label="收起面板" onClick={() => { setPanel(''); closeTrigger.current?.focus(); }}><X size={18} /></button>
            </div>
            {panel === 'settings' ? (
              <>
                <div className="map-periods" role="group" aria-label="切换岛屿昼夜时间">
                  {DAY_PERIOD_ORDER.map(id => {
                    const Icon = PERIOD_ICONS[id];
                    return <button key={id} type="button" aria-pressed={periodId === id} onClick={() => setPeriodId(id)}>
                      <Icon size={19} />{DAY_PERIODS[id].label}
                    </button>;
                  })}
                </div>
                <div className="map-options">
                  <button type="button" aria-pressed={soundEnabled} onClick={onToggleSound}>
                    {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}{soundEnabled ? '关闭音效' : '开启音效'}
                  </button>
                  {webglSupported && !sceneError && (
                    <button type="button" onClick={() => { resetView(); setMode(useThree ? '2d' : '3d'); }}>
                      <Layers size={17} />{useThree ? '2.5D 地图' : '3D 地图'}
                    </button>
                  )}
                </div>
                {useThree && <div className="map-options">
                  <button type="button" aria-label="放大地图" onClick={() => sceneRef.current?.adjustZoom(0.22)}><Plus size={17} /></button>
                  <button type="button" aria-label="缩小地图" onClick={() => sceneRef.current?.adjustZoom(-0.22)}><Minus size={17} /></button>
                  <button type="button" onClick={resetView}><RotateCcw size={15} /> 重置视角</button>
                </div>}
              </>
            ) : (
              <>
                <div className="map-index">
                  {ISLAND_ZONES.map(zone => {
                    const locked = zone.id === 'mist' && !treasure.unlocked;
                    return <button key={zone.id} type="button" style={{ '--zone-ink': zone.accent }}
                      onClick={() => {
                        setPanel('');
                        if (locked) { onOpenCodex?.(); return; }
                        setPreviewedZoneId(zone.id);
                        sceneRef.current?.previewZone(zone.id);
                      }}>
                      <small>{zone.code}</small>
                      {zone.name} {locked && <Lock size={13} />}
                    </button>;
                  })}
                </div>
                <div className="map-options">
                  <button type="button" onClick={() => { setPanel(''); onOpenCodex?.(); }}>
                    <Sparkles size={15} /> 图鉴 {treasure.count}/{treasure.total}
                  </button>
                  <button type="button" onClick={handleRandomExplore}><Shuffle size={15} /> 随便逛逛</button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
});
