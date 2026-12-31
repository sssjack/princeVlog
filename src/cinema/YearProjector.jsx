import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Clapperboard, MapPin, Pause, Play, RefreshCw } from 'lucide-react';
import { annualFrames, frameFor } from './frames.js';
import { LetterDialog, LETTER_SLUG } from './LetterFilm.jsx';

const DURATION = 7200;
const FRAME_KEY = 'pv-last-frame';
function preferredYear() {
  const urlYear = new URLSearchParams(window.location.search).get('frame');
  if (urlYear) return urlYear;
  try { return localStorage.getItem(FRAME_KEY); } catch { return null; }
}
const pad = number => String(number).padStart(2, '0');

export function YearProjector({ articles, error, covered, Link, onVisibilityChange }) {
  const frames = useMemo(() => annualFrames(articles || []), [articles]);
  const stage = useRef(null);
  const strip = useRef(null);
  const touch = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [requested, setRequested] = useState(preferredYear);
  const current = frames.find(f => f.year === requested) || [...frames].reverse().find(f => !f.teaser) || frames[0];
  const index = frames.indexOf(current);
  const count = frames.length;
  const hasFilm = count > 1;
  const [visible, setVisible] = useState(true);
  const [inTab, setInTab] = useState(!document.hidden);
  const running = playing && !covered && visible && inTab;

  useEffect(() => {
    const onChange = () => setInTab(!document.hidden);
    const onPop = () => {
      setRequested(preferredYear());
      setPlaying(false);
    };
    window.addEventListener('popstate', onPop);
    document.addEventListener('visibilitychange', onChange);
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio > 0.35);
      onVisibilityChange?.(entry.isIntersecting);
    }, { threshold: [0, 0.35] }) : null;
    observer?.observe(stage.current);
    return () => {
      document.removeEventListener('visibilitychange', onChange);
      window.removeEventListener('popstate', onPop);
      observer?.disconnect();
    };
  }, [onVisibilityChange]);

  useLayoutEffect(() => {
    const rail = strip.current;
    const button = rail?.children[index];
    if (!button) return;
    function centerFrame(smooth = false) {
      if (rail.scrollWidth <= rail.clientWidth) return;
      const left = button.offsetLeft - (rail.clientWidth - button.offsetWidth) / 2;
      const animate = smooth && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      rail.scrollTo?.({ left, behavior: animate ? 'smooth' : 'instant' });
    }
    centerFrame(true);
    if (typeof ResizeObserver !== 'function') return;
    let lastWidth = rail.clientWidth;
    const observer = new ResizeObserver(() => {
      if (lastWidth === rail.clientWidth) return;
      lastWidth = rail.clientWidth;
      centerFrame();
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, [index, count]);

  function select(next, manual = true) {
    if (!count) return;
    const frame = frames[(next + count) % count];
    if (manual) {
      setPlaying(false);
      try { localStorage.setItem(FRAME_KEY, frame.year); } catch {}
    }
    setRequested(frame.year);
    const url = new URL(window.location.href);
    url.searchParams.set('frame', frame.year);
    window.history.replaceState(window.history.state, '', url);
  }

  useEffect(() => {
    if (!running || count < 2) return;
    const timer = window.setTimeout(() => select(index + 1, false), DURATION);
    return () => window.clearTimeout(timer);
  }, [running, index, frames]);

  function handleKey(event) {
    if (letterOpen || !hasFilm || event.altKey || event.metaKey || event.ctrlKey || event.isComposing) return;
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    select(next);
    if (strip.current?.contains(event.target)) {
      strip.current.children[(next + count) % count]?.focus({ preventScroll: true });
    }
  }

  function endSwipe(event) {
    const start = touch.current;
    touch.current = null;
    if (!start || !hasFilm || event.touches.length) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) select(index + (dx < 0 ? 1 : -1));
  }

  const poster = current || frameFor(/^(201[89]|202[0-6])$/.test(requested) ? requested : '2026');
  const Heading = current ? 'h1' : 'div';
  const url = current && `/article/${encodeURIComponent(current.article.slug)}`;
  return (
    <section className="year-projector" aria-label="人生放映厅" aria-roledescription="轮播"
      onKeyDown={handleKey} ref={stage} style={{ '--play-duration': `${DURATION}ms` }}>
      <div className="film-stage"
        onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
        onTouchCancel={() => { touch.current = null; }} onTouchEnd={endSwipe}>
        <picture key={poster.year} className="film-art" style={{ '--focal': poster.position || '72%',
          backgroundImage: poster.preview && poster.preview !== poster.image ? 'url(' + JSON.stringify(poster.preview) + ')' : undefined }}>
          <img src={poster.image} alt={poster.alt || ''} fetchPriority="high" draggable="false"
            onError={event => { event.currentTarget.hidden = true; }} />
        </picture>
        <div className="film-content">
          {error ? <div className="film-error" role="alert">
            <p>年记暂时没能载入。</p>
            <button type="button" onClick={() => window.location.reload()}><RefreshCw size={16} /> 重新加载</button>
          </div> : articles ? <>
            <div className="film-copy" aria-live={playing ? 'off' : 'polite'} aria-atomic="true" key={poster.year}>
              <div className="film-overline">
                <Clapperboard size={18} aria-hidden="true" /> 人生放映厅
                {current && <><i /> <span>{pad(index + 1)} / {pad(count)}</span></>}
              </div>
              <Heading className="frame-heading">
                {current && <time dateTime={current.year}>{current.year}</time>}
                <span>{current?.title || '写代码，也记录生活'}</span>
              </Heading>
              <p>{current?.caption || '我是 Prince，在这座岛上收藏写过的故事和沿途的照片。'}</p>
            </div>
            <div className="film-actions">
              <Link className="film-read" to={url || '/articles'}>
                {current?.teaser ? '看预告' : current ? '读这一年' : '读文章'} <ArrowRight size={19} />
              </Link>
              {current?.article?.slug === LETTER_SLUG && !current.teaser && (
                <button type="button" className="film-letter" aria-haspopup="dialog"
                  onClick={() => { setPlaying(false); setLetterOpen(true); }}>
                  <Play size={17} fill="currentColor" aria-hidden="true" /> 看一封信
                </button>
              )}
            </div>
          </> : <p className="film-wait" role="status"><Clapperboard size={20} /> 正在装入年记…</p>}
        </div>
        {current && !current.teaser && <div className="film-location"><MapPin size={16} /> {current.place}</div>}
      </div>
      {hasFilm && <div className="film-deck">
        <div className="film-controls" role="group" aria-label="放映控制">
          <button type="button" aria-label="上一年" onClick={() => select(index - 1)}><ChevronLeft /></button>
          <button type="button" aria-pressed={playing} className="film-play" aria-label={playing ? '暂停放映' : '自动放映'} title={playing ? '暂停放映' : '自动放映'}
            onClick={() => setPlaying(v => !v)}>
            {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
          </button>
          <button type="button" aria-label="下一年" onClick={() => select(index + 1)}><ChevronRight /></button>
        </div>
        <div className="film-strip" ref={strip} role="group" aria-label="按年份选片">
          {frames.map((frame, i) => (
            <button type="button" key={frame.year} aria-pressed={i === index} tabIndex={i === index ? 0 : -1}
              onClick={() => select(i)} aria-label={`${frame.year} 年，${frame.title}`}>
              <img src={frame.preview} alt="" draggable="false" loading="lazy" style={{objectPosition: frame.position || '72%'}} />
              <span>{frame.year}</span>
              {running && i === index && <i key={frame.year} />}
            </button>
          ))}
        </div>
      </div>}
      {letterOpen && <LetterDialog onClose={() => setLetterOpen(false)} />}
    </section>
  );
}
