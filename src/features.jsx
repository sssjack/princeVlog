import { isAnnualArticle } from './island/yearChronicle.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  X,
  Camera,
  Clock3,
  Feather,
  MailOpen,
  Sparkles,
  History,
  MapPin,
  ChevronDown,
  FlipHorizontal2,
  Map as MapIcon,
} from 'lucide-react';
import './features.css';
import { ArticleResponses, clearResponseAnchor, jumpToResponse } from './cinema/readingAnchors.js';
import { createSpotlightHandlers, createTiltHandlers, prefersReducedMotion, useReveal } from './motion.js';
import { YEAR_CHRONICLE, getCuratedArticle, getCuratedYear } from './island/yearChronicle.js';
import { ISLAND_ZONES } from './island/config.js';
import { HiddenRelicButton } from './island/HiddenRelicButton.jsx';
import { getRelicForYear, useTreasureGame } from './island/treasure.js';
import { MuseumRadio } from './island/MuseumRadio.jsx';
import { DailyExhibit } from './island/DailyExhibit.jsx';
import { RelicShowcase } from './island/RelicShowcase.jsx';
import lighthouse from './assets/time-voyage.webp';
import './homeHall.css';

import { BASE, replaceSiteQuery, useLoad, useSiteQuery, cycleFocus } from './site.js';
import { ExhibitHeading, CollectionEmpty, YearStories, SiteLink, Status, StoryCard, getArchiveSpan, pickCardVariant } from './collection/Collection.jsx';
export { Cover, getArchiveSpan, SiteLink, StoryCard } from './collection/Collection.jsx';
export { SearchArticles } from './collection/ArticleArchive.jsx';
export { request } from './site.js';

function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useReveal(delay);
  return (
    <Tag ref={ref} className={`reveal ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

const date = (value) => (value ? String(value).slice(0, 10) : '');
function SectionTitle({ index, title, description, to, linkText = '查看全部' }) {
  return (
    <div className="feature-heading">
      <div>
        {index && <span className="section-index">{index}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {to && (
        <SiteLink to={to}>
          {linkText} <ArrowRight size={15} />
        </SiteLink>
      )}
    </div>
  );
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了 · 安静读会儿字';
  if (hour < 12) return '早安 · 把今天留下来';
  if (hour < 18) return '午后 · 慢慢翻几页';
  return '夜色温柔 · 适合阅读';
}

function albumCover(album) {
  const demoCover = 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80';
  if (album.coverUrl === demoCover) {
    const uploaded = album.photos.find(photo => photo.imageUrl?.startsWith(BASE + '/uploads/'));
    if (uploaded) return uploaded.imageUrl;
  }
  return album.coverUrl || album.photos[0]?.imageUrl;
}

export function HomeExperience({
  children,
  heroSlot = null,
  renderProjector,
  bootstrapState,
  onOpenCodex,
  onLocateZone,
  onActiveZoneChange,
  onOpenTimeMachine,
  onOpenStory,
  onLibraryReady,
}) {
  const state = useLoad('/public/library');
  const ownBootstrap = useLoad(bootstrapState ? null : '/public/bootstrap');
  const bootstrap = bootstrapState || ownBootstrap;
  const [mottoIndex, setMottoIndex] = useState(0);
  const [notePaused, setNotePaused] = useState(false);
  const noteTilt = useMemo(() => createTiltHandlers(4.5), []);
  const [shelf, setShelf] = useState('featured');
  const [flippedAlbum, setFlippedAlbum] = useState(null);
  const treasure = useTreasureGame();
  const mottoCount = bootstrap.data?.settings?.mottoes?.length || 0;
  const hasLatestMoment = Boolean(state.data?.moments?.[0]);
  const dataReady = Boolean(state.data && bootstrap.data);
  const activeZoneRef = useRef(null);

  useEffect(() => {
    if (state.data) onLibraryReady?.(state.data);
  }, [state.data, onLibraryReady]);

  // Scroll-spy: highlight the island zone matching the section in view
  useEffect(() => {
    if (!dataReady || !onActiveZoneChange || typeof IntersectionObserver === 'undefined') return undefined;
    const nodes = Array.from(document.querySelectorAll('.museum-hall [data-island-zone]'));
    if (!nodes.length) return undefined;
    const ratios = new Map();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => ratios.set(entry.target, entry.isIntersecting ? entry.intersectionRatio : 0));
        let best = null;
        let bestRatio = 0;
        ratios.forEach((ratio, node) => {
          if (ratio > bestRatio) {
            bestRatio = ratio;
            best = node;
          }
        });
        const zoneId = best ? best.getAttribute('data-island-zone') : null;
        if (zoneId && zoneId !== activeZoneRef.current) {
          activeZoneRef.current = zoneId;
          onActiveZoneChange(zoneId);
        }
      },
      { threshold: [0, 0.15, 0.35, 0.6], rootMargin: '-20% 0px -35% 0px' }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [dataReady, onActiveZoneChange, shelf]);

  useEffect(() => {
    if (hasLatestMoment || mottoCount <= 1 || notePaused || window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return undefined;
    const timer = window.setInterval(() => {
      setMottoIndex((current) => (current + 1) % mottoCount);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [hasLatestMoment, mottoCount, notePaused]);

  const hero = renderProjector ? renderProjector(state) : heroSlot;
  if (!state.data || !bootstrap.data)
    return (
      <div className="home feature-home">
        {hero}
        <Status
          state={
            state.error
              ? state
              : bootstrap.error
                ? bootstrap
                : state.loading
                  ? state
                  : bootstrap
          }
        />
      </div>
    );
  const { moments, years, albums, stats, articles = [], timeline } = state.data;
  const { settings, recommendedArticles, latestArticles } = bootstrap.data;
  const IntroHeading = renderProjector && articles.some(article => article.slug && isAnnualArticle(article) && /^20\d{2}$/.test(article.year)) ? 'h2' : 'h1';
  const latest = moments[0];
  const mottoes = settings.mottoes?.length
    ? settings.mottoes
    : ['把时间花在热爱的事情上。'];
  const activeMotto = mottoes[mottoIndex % mottoes.length];
  const recentList = (latestArticles.length ? latestArticles : articles)
    .slice()
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
    .slice(0, 5);
  const featuredList = (recommendedArticles.length ? recommendedArticles : recentList).slice(0, 3);
  const totalEvents = (timeline?.years || []).reduce((sum, g) => sum + (g.events?.length || 0), 0);
  const totalPhotos = albums.reduce((sum, al) => sum + (al.photos?.length || 0), 0);
  const hasUpdates = recentList.length > 0 && (
    recentList.length !== featuredList.length || recentList.some((item, i) => item.slug !== featuredList[i].slug)
  );
  const hasDaily = settings.features?.dailyExhibit !== false && (
    (articles.length ? articles : latestArticles).some((a) => a.slug && a.title)
    || albums.some((album) => album.photos?.some((photo) => photo.imageUrl))
  );
  const shelves = [
    { id: 'featured', name: '精选故事' },
    ...(hasUpdates ? [{ id: 'recent', name: '最近更新' }] : []),
    ...(hasDaily ? [{ id: 'daily', name: '每日展览' }] : []),
  ];

  function zoneCountLabel(zoneId) {
    if (zoneId === 'dock') return '馆长接待处';
    if (zoneId === 'lighthouse') return `${years.length} 个年度 · ${totalEvents} 节点`;
    if (zoneId === 'forest') return `${articles.length || stats.articles} 篇藏品`;
    if (zoneId === 'bay') return `${albums.length} 本相册 · ${totalPhotos} 张`;
    if (zoneId === 'bazaar') return '5 件弯路展品 · 1 件隐藏';
    if (zoneId === 'mist') return treasure.unlocked ? '已解锁' : `${treasure.count}/${treasure.total} 展品`;
    return '';
  }

  return (
    <div className="home feature-home">
      {hero}

      <div id="museum-hall" className="museum-hall">
        {onOpenStory && <RelicShowcase onRead={onOpenStory} />}
        <section className="feature-hero feature-width" data-island-zone="dock">
          <div className="hero-copy">
            <div className="hero-masthead hero-stagger-1">
              <span className="feature-eyebrow">
                中央码头　/　馆长来信
              </span>
              <span className="hero-greeting-pill">{getTimeGreeting()}</span>
            </div>
            <IntroHeading className="hero-stagger-2">{settings.heroTitle || '写代码，也记录生活。'}</IntroHeading>
            <p className="hero-stagger-3">
              {settings.heroSubtitle || (
                <>
                  我是 {settings.ownerName || 'Prince'}。从 2018 年起，我把年终总结、沿途照片和一些奇怪的想法收进了这座岛。
                </>
              )}
            </p>
            <div className="feature-actions hero-stagger-4">
              <SiteLink className="solid-link" to="/articles">
                走进思想森林 <ArrowRight size={17} />
              </SiteLink>
              <SiteLink className="hero-ghost-link" to="/about">
                认识一下我
              </SiteLink>
              {onOpenCodex && settings.features?.treasureGame !== false ? (
                <button type="button" className="hero-ghost-link" onClick={onOpenCodex}>
                  <Sparkles size={15} /> 寻宝图鉴 {treasure.count}/{treasure.total}
                </button>
              ) : null}
            </div>
            <p className="real-stats hero-stagger-5">
              {stats.years} 年记录 · {stats.articles} 篇文章 · {stats.albums}{' '}
              本相册
            </p>
          </div>
          <div
            className="now-note-stage hero-stagger-3"
            onMouseEnter={() => setNotePaused(true)}
            onMouseLeave={() => setNotePaused(false)}
          >
            <aside className="now-note tilt-card" {...noteTilt}>
              <span className="tilt-glare" aria-hidden="true" />
              <div className="now-note-top">
                <span className="now-note-badge">{latest ? '此刻' : '一句话'}</span>
                <span className="now-note-stamp">
                  {latest ? 'DOCK BOARD' : 'NOTICE'}
                </span>
              </div>
              <p className="motto-text" key={latest ? latest.id : activeMotto}>
                {latest?.content || activeMotto}
              </p>
              {!latest && mottoes.length > 1 && (
                <div className="motto-dots" aria-label="切换人生格言">
                  {mottoes.map((m, idx) => (
                    <button
                      key={m}
                      type="button"
                      className={`motto-dot ${idx === mottoIndex % mottoes.length ? 'active' : ''}`}
                      aria-label={`第 ${idx + 1} 句格言`}
                      onClick={() => setMottoIndex(idx)}
                    />
                  ))}
                </div>
              )}
              {latest?.imageUrl && (
                <div className="now-note-media">
                  <img src={latest.imageUrl} alt="最新短记配图" loading="lazy" />
                </div>
              )}
              <div className="now-note-footer">
                {latest ? (
                  <time>{latest.date}</time>
                ) : (
                  <small>{settings.ownerName || 'Prince'}</small>
                )}
                <SiteLink to="/moments">
                  所有短记 <ArrowRight size={14} />
                </SiteLink>
              </div>
            </aside>
          </div>
        </section>

        {settings.features?.museumRadio !== false ? (
          <div className="feature-width museum-radio-wrap">
            <MuseumRadio broadcasts={settings.radioBroadcasts} />
          </div>
        ) : null}

        <details className="feature-width hall-directory" data-island-zone="dock">
          <summary>
            <MapIcon size={20} aria-hidden="true" />
            六大展区导览
            <ChevronDown size={20} aria-hidden="true" />
          </summary>
          <div className="zone-directory">
            {ISLAND_ZONES.map((z) => {
              if (!treasure.enabled && z.id === 'mist') return null;
              const locked = z.id === 'mist' && !treasure.unlocked;
              const body = (
                <>
                  <span className="zone-dir-code">{z.code}</span>
                  <div className="zone-dir-body">
                    <strong>{z.name}</strong>
                    <small>{z.enName}</small>
                    <p>{locked ? `集齐 ${treasure.total} 件失踪展品即可解锁这片西侧迷雾岛屿。` : z.shortDesc}</p>
                  </div>
                </>
              );
              if (onLocateZone) {
                return (
                  <div
                    key={z.id}
                    className={`zone-dir-item is-locatable ${locked ? 'is-locked' : ''}`}
                    style={{ '--dir-accent': z.accent }}
                  >
                    <button
                      type="button"
                      className="zone-dir-locate"
                      aria-label={`在岛上定位${z.name}`}
                      onClick={() => onLocateZone(z.id)}
                    >
                      {body}
                      <span className="zone-dir-locate-hint"><MapPin size={12} /> 在岛上定位</span>
                    </button>
                    <span className="zone-dir-count">
                      {zoneCountLabel(z.id)}
                      {locked ? (
                        <button type="button" className="zone-dir-direct" onClick={() => onOpenCodex?.()}>
                          看线索 <ArrowRight size={13} />
                        </button>
                      ) : (
                        <SiteLink to={z.route} className="zone-dir-direct">
                          直达 <ArrowRight size={13} />
                        </SiteLink>
                      )}
                    </span>
                  </div>
                );
              }
              return (
                <SiteLink
                  key={z.id}
                  to={z.route}
                  className={`zone-dir-item ${locked ? 'is-locked' : ''}`}
                  style={{ '--dir-accent': z.accent }}
                >
                  {body}
                  <span className="zone-dir-count">
                    {zoneCountLabel(z.id)}
                    <ArrowRight size={15} />
                  </span>
                </SiteLink>
              );
            })}
          </div>
        </details>

        <Reveal as="section" className="feature-width feature-section hall-reading" data-island-zone="forest">
          <header className="hall-heading">
            <h2>思想森林</h2>
            {shelves.length > 1 && (
              <div className="hall-shelves" role="group" aria-label="切换展览">
                {shelves.map((item) => (
                  <button key={item.id} type="button" aria-pressed={shelf === item.id} onClick={() => setShelf(item.id)}>
                    {item.name}
                  </button>
                ))}
              </div>
            )}
            <SiteLink to="/articles">全部文章 <ArrowRight size={16} /></SiteLink>
          </header>
          {shelf === 'daily' && (
            <DailyExhibit
              articles={articles.length ? articles : latestArticles}
              albums={albums}
              LinkComponent={SiteLink}
            />
          )}
          {shelf === 'featured' && (
            <div className="story-grid">
              {featuredList.map((a, idx) => <StoryCard key={a.id} article={a} index={idx} />)}
              {!featuredList.length && <p>故事正在整理中。</p>}
            </div>
          )}
          {shelf === 'recent' && <div className="recent-stories">
            {recentList.map((a, idx) => {
              const meta = getCuratedArticle(a, idx);
              return (
                <SiteLink
                  key={a.id}
                  to={`/article/${a.slug}`}
                  style={{
                    '--stagger': `${idx * 55}ms`,
                    '--row-accent': meta.palette?.accent || 'var(--accent)',
                  }}
                >
                  <div className="recent-date-col">
                    <span className="recent-vol">{meta.isAnnual ? meta.yearKey : meta.code}</span>
                    <time>{date(a.updatedAt)}</time>
                  </div>
                  <div className="recent-main-col">
                    <strong>{a.title}</strong>
                    {meta.subtitle ? <p className="recent-sub">{meta.subtitle}</p> : null}
                    {meta.isAnnual && meta.tags.length > 0 ? (
                      <div className="recent-tags">
                        {meta.tags.slice(0, 3).map((t) => (
                          <em key={t}>{t}</em>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <span className="recent-cat-col">
                    {a.categoryName}
                    <ArrowRight size={16} />
                  </span>
                </SiteLink>
              );
            })}
          </div>}
        </Reveal>

        <Reveal as="section" className="feature-width feature-section hall-archive" data-island-zone="lighthouse">
          <header className="hall-heading">
            <h2>时间灯塔</h2>
            <SiteLink to="/timeline">时间轴 <ArrowRight size={16} /></SiteLink>
            <SiteLink to="/years">年度档案 <ArrowRight size={16} /></SiteLink>
          </header>
          <div className="hall-chronicle">
            {onOpenTimeMachine && (
              <button type="button" className="hall-launch" aria-label="启动时间机器" onClick={() => onOpenTimeMachine()}>
                <img src={lighthouse} width={1659} height={948} alt="" loading="lazy" />
                {!years.length && <strong>2018 — 2026</strong>}
                <span><History size={17} /> 启动时间机器</span>
              </button>
            )}
            {years.slice(0, 4).map((y) => {
              const meta = getCuratedYear(y);
              return (
                <SiteLink
                  key={y.year}
                  to={`/year/${y.year}`}
                  className="hall-book"
                  style={{
                    '--book-ink': meta.palette?.ink || 'var(--ink)',
                    '--book-accent': meta.palette?.accent || 'var(--accent)',
                    '--book-paper': meta.palette?.bg || 'var(--panel-solid)',
                  }}
                >
                  <small>{meta.code}</small>
                  <strong>{y.year}</strong>
                  <p>{meta.subtitle}</p>
                  <span>{meta.city || '翻开这年'} <ArrowRight size={15} /></span>
                </SiteLink>
              );
            })}
          </div>
        </Reveal>

        <Reveal as="section" className="feature-width feature-section hall-bay" data-island-zone="bay">
          <header className="hall-heading">
            <h2>记忆海湾</h2>
            <SiteLink to="/trips">旅行故事 <ArrowRight size={16} /></SiteLink>
            <SiteLink to="/gallery">全部相册 <ArrowRight size={16} /></SiteLink>
          </header>
          <div className="hall-prints">
            {albums.slice(0, 3).map((album) => {
              const cover = albumCover(album);
              const photo = album.photos.find((item) => item.imageUrl === cover);
              const flipped = flippedAlbum === album.id;
              return (
                <article key={album.id} className="hall-print">
                  {cover && (
                    <button
                      type="button"
                      className="hall-photo"
                      aria-pressed={flipped}
                      aria-label={flipped
                        ? `看正面：${album.title}。${date(photo?.shotAt)} ${photo?.caption || album.description || ''}`
                        : `翻面：${album.title}`}
                      onClick={() => setFlippedAlbum(flipped ? null : album.id)}
                    >
                      <span className="hall-photo-sheet">
                        <img src={cover} alt={album.title} loading="lazy" aria-hidden={flipped} />
                        <span className="hall-photo-note" aria-hidden={!flipped}>
                          {photo?.shotAt && <time>{date(photo.shotAt)}</time>}
                          <span>{photo?.caption || album.description || album.title}</span>
                        </span>
                      </span>
                      <span className="hall-turn"><FlipHorizontal2 size={15} /> {flipped ? '看正面' : '翻面'}</span>
                    </button>
                  )}
                  <SiteLink to={`/gallery?album=${encodeURIComponent(album.id)}`}>
                    <strong>{album.title}</strong>
                    {albums.length === 1 && album.description && <p>{album.description}</p>}
                    <small>{album.photos.length} 张照片</small>
                    <ArrowRight size={17} />
                  </SiteLink>
                </article>
              );
            })}
          </div>
        </Reveal>

        <Reveal className="feature-width home-extras" delay={60} data-island-zone="bazaar">{children}</Reveal>
      </div>
    </div>
  );
}

function PhotoImage({ photo, full = false }) {
  const [failed, setFailed] = useState(false);
  if (failed || !photo.imageUrl) {
    return (
      <span className="gallery-unavailable">
        <Camera size={27} />照片暂时无法显示
        {full && photo.imageUrl && <button type="button" onClick={() => setFailed(false)}>重新加载</button>}
      </span>
    );
  }
  return (
    <img src={photo.imageUrl} alt={photo.title || '生活照片'} loading={full ? 'eager' : 'lazy'}
      decoding="async" onError={() => setFailed(true)} />
  );
}

export function Lightbox({ photos, index, onClose, onIndex }) {
  const dialog = useRef(null);
  const touch = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const photo = photos[index];
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  const move = (amount) =>
    onIndex((index + amount + photos.length) % photos.length);
  return (
    <dialog
      ref={dialog}
      className="photo-dialog"
      aria-label="照片大图浏览"
      onCancel={(e) => {
        e.preventDefault();
        close.current();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => {
        e.stopPropagation();
        cycleFocus(e, dialog.current);
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          move(-1);
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          move(1);
        }
      }}
    >
      <button
        className="lightbox-close"
        onClick={onClose}
        aria-label="关闭大图"
      >
        <X />
      </button>
      <figure
        key={photo.id || index}
        onTouchStart={(e) => {
          touch.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
        }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={(e) => {
          if (!touch.current || e.touches?.length || !e.changedTouches?.length) return;
          const dx = e.changedTouches[0].clientX - touch.current[0];
          const dy = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy))
            move(dx > 0 ? -1 : 1);
          touch.current = null;
        }}
      >
        <PhotoImage photo={photo} full />
        <figcaption aria-live="polite" aria-atomic="true">
          <strong>{photo.title || '未命名照片'}</strong>
          {photo.caption && <p>{photo.caption}</p>}
          <span>
            {photo.shotAt && `${date(photo.shotAt)} · `}{index + 1} / {photos.length}
          </span>
        </figcaption>
      </figure>
      {photos.length > 1 && (
        <div className="lightbox-controls">
          <button onClick={() => move(-1)} aria-label="上一张">
            <ArrowLeft />
          </button>
          <button onClick={() => move(1)} aria-label="下一张">
            <ArrowRight />
          </button>
        </div>
      )}
    </dialog>
  );
}
export function PhotoGrid({ photos }) {
  const [selected, setSelected] = useState(null);
  return (
    <>
      <div className="feature-photo-grid">
        {photos.map((p, i) => (
          <button
            key={p.id}
            style={{ '--stagger': `${Math.min(i, 8) * 55}ms` }}
            onClick={() => setSelected(i)}
            aria-label={`查看大图：${p.title}`}
          >
            <span className="photo-frame">
              <PhotoImage photo={p} key={p.imageUrl} />
            </span>
            <span>{p.title}</span>
          </button>
        ))}
      </div>
      {selected !== null && photos[selected] && (
        <Lightbox
          photos={photos}
          index={selected}
          onIndex={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
function AlbumCover({ album }) {
  const [failed, setFailed] = useState(false);
  const image = albumCover(album);
  return image && !failed ? (
    <img src={image} alt="" loading="lazy" onError={() => setFailed(true)} />
  ) : (
    <span className="album-empty-cover"><Camera size={30} />{image ? '封面暂不可用' : '还没有封面'}</span>
  );
}

export function GalleryExperience({ soundEnabled = false, onNotify } = {}) {
  const state = useLoad('/public/library');
  const params = new URLSearchParams(useSiteQuery());
  const albumId = params.get('album');
  const mode = params.get('view') === 'date' ? 'date' : 'folder';
  function setMode(value) {
    replaceSiteQuery('/gallery', new URLSearchParams(value === 'date' ? { view: value } : {}));
  }
  if (!state.data) return <Status state={state} />;
  const { albums, trips } = state.data;
  const selected = albums.find((a) => a.id === albumId);
  if (albumId && !selected)
    return (
      <section className="page-shell">
        <CollectionEmpty title="相册不存在或未公开">
          <SiteLink to="/gallery">返回全部相册 <ArrowRight size={16} /></SiteLink>
        </CollectionEmpty>
      </section>
    );
  const photos = selected?.photos || albums.flatMap((a) => a.photos);
  const groups = new Map();
  if (!selected && mode === 'date') {
    photos.forEach(photo => {
      const day = date(photo.shotAt) || '日期未记录';
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(photo);
    });
  }
  return (
    <section className="page-shell collection-page gallery-page">
      <ExhibitHeading zoneId="bay" title={selected?.title || '生活相册'}
        back={selected ? '/gallery' : '/'} backLabel={selected ? '全部相册' : '人生群岛'}>
        {!selected && <HiddenRelicButton exhibitId="mini-camera" soundEnabled={soundEnabled} onNotify={onNotify} />}
      </ExhibitHeading>
      {selected ? (
        <>
          {selected.description && <p className="album-intro">{selected.description}</p>}
          <PhotoGrid photos={photos} />
          {!photos.length && <CollectionEmpty title="这个相册暂时没有照片">
            <SiteLink to="/gallery">看看其他相册 <ArrowRight size={16} /></SiteLink>
          </CollectionEmpty>}
          <TripLinks
            trips={trips.filter((t) => t.albumIds.includes(selected.id))}
          />
        </>
      ) : (
        <>
          <div className="gallery-toolbar-row">
            <div className="segmented" role="group" aria-label="浏览方式">
              <button
                aria-pressed={mode === 'folder'}
                className={mode === 'folder' ? 'active' : ''}
                onClick={() => setMode('folder')}
              >
                按相册
              </button>
              <button
                aria-pressed={mode === 'date'}
                className={mode === 'date' ? 'active' : ''}
                onClick={() => setMode('date')}
              >
                按日期
              </button>
            </div>
            <span className="photo-count" role="status">
              <Camera size={16} /> {mode === 'date' ? groups.size + ' 天' : albums.length + ' 本'} · {photos.length} 张照片
            </span>
          </div>
          {mode === 'folder' ? (
            <div className="album-covers">
              {albums.map((a, idx) => (
                <SiteLink
                  key={a.id}
                  to={`/gallery?album=${encodeURIComponent(a.id)}`}
                  style={{ '--stagger': `${Math.min(idx, 6) * 70}ms` }}
                >
                  <span className="album-frame">
                    <AlbumCover album={a} />
                  </span>
                  <h2>{a.title}</h2>
                  <p>{a.description}</p>
                  <small>{a.photos.length} 张照片</small>
                </SiteLink>
              ))}
            </div>
          ) : (
            [...groups.keys()]
              .sort((a, b) => a === '日期未记录' ? 1 : b === '日期未记录' ? -1 : b.localeCompare(a))
              .map((day) => (
                <section key={day} className="feature-section">
                  <h2>{day}</h2>
                  <PhotoGrid photos={groups.get(day)} />
                </section>
              ))
          )}
          {(!albums.length || (mode === 'date' && !photos.length)) && (
            <CollectionEmpty title="还没有公开的照片" description="可以先去看看照片背后的故事。" />
          )}
        </>
      )}
    </section>
  );
}
export function TripLinks({ trips = [] }) {
  return trips.length ? (
    <aside className="related-block">
      <h3>相关旅行故事</h3>
      {trips.map((t) => (
        <SiteLink key={t.id} to={`/trip/${t.id}`}>
          {t.title}
          <ArrowRight size={16} />
        </SiteLink>
      ))}
    </aside>
  ) : null;
}

export function LibraryPage({ path, Markdown, soundEnabled = false, onNotify, onOpenTimeMachine }) {
  const state = useLoad('/public/library');
  const [month, setMonth] = useState('');
  const [showAllEvents, setShowAllEvents] = useState(false);
  if (!state.data) return <Status state={state} />;
  const data = state.data;
  if (path === '/moments') {
    const months = [...new Set(data.moments.map((m) => m.date.slice(0, 7)))]
      .sort()
      .reverse();
    return (
      <section className="page-shell moments-page">
        <div className="page-title">
          <span>NOW & THEN</span>
          <h1>此刻</h1>
          <p>一句话、一张照片，也是值得留下的一天。</p>
        </div>
        {months.length > 0 && <label className="month-filter">
          按月份查看
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">所有月份</option>
            {months.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>}
        {(month ? [month] : months).map((m) => (
          <section key={m} className="month-group">
            <h2>{m}</h2>
            {data.moments
              .filter((entry) => entry.date.startsWith(m))
              .map((entry) => (
                <article className="moment-card" key={entry.id}>
                  <time>{entry.date}</time>
                  <p>{entry.content}</p>
                  {entry.imageUrl && (
                    <PhotoGrid
                      photos={[
                        {
                          id: entry.id,
                          imageUrl: entry.imageUrl,
                          title: entry.title || '此刻',
                          caption: entry.content,
                          shotAt: entry.date,
                        },
                      ]}
                    />
                  )}
                </article>
              ))}
          </section>
        ))}
        {!months.length && <CollectionEmpty title="还没有公开的短记" description="第一条短记，留给下一个想记录的瞬间。" />}
      </section>
    );
  }
  if (path === '/years')
    return (
      <section className="page-shell collection-page yearbook-page">
        <ExhibitHeading zoneId="lighthouse" title="年度档案">
          <HiddenRelicButton exhibitId="mist-key" soundEnabled={soundEnabled} onNotify={onNotify} />
        </ExhibitHeading>
        {onOpenTimeMachine && <YearStories compact={data.years.length > 0} onOpenTimeMachine={onOpenTimeMachine} />}
        {data.years.length > 0 && <section className="yearbook-section">
          <h2>按年翻阅</h2>
          <div className="year-previews">
          {data.years.map((y, idx) => {
            const meta = getCuratedYear(y);
            return (
              <SiteLink
                key={y.year}
                to={`/year/${y.year}`}
                data-year={y.year}
                className="spotlight-card year-plate"
                style={{
                  '--stagger': `${Math.min(idx, 8) * 55}ms`,
                  '--plate-accent': meta.palette?.accent || 'var(--accent)',
                  '--plate-bg': meta.palette?.tagBg || 'var(--panel-solid)',
                }}
              >
                <div className="year-plate-top">
                  <small>{meta.code || y.year}</small>
                  {meta.city ? <small>{meta.city}</small> : null}
                </div>
                <strong>{y.year}</strong>
                <p>{meta.subtitle}</p>
                {meta.tags?.length > 0 ? (
                  <div className="year-plate-tags">
                    {meta.tags.slice(0, 3).map((t) => (
                      <em key={t}>{t}</em>
                    ))}
                  </div>
                ) : null}
                <span className="year-plate-foot">
                  {y.articles.length} 篇记录 · {y.events.length} 个节点
                </span>
              </SiteLink>
            );
          })}
          </div>
        </section>}
        <div className="collection-actions yearbook-links">
          <SiteLink to="/timeline">查看时间轴 <ArrowRight size={16} /></SiteLink>
          <SiteLink to="/articles">全部文章 <ArrowRight size={16} /></SiteLink>
        </div>
      </section>
    );
  if (path.startsWith('/year/')) {
    const yearKey = path.split('/').pop();
    const year = data.years.find(y => String(y.year) === yearKey);
    if (!year)
      return (
        <section className="page-shell">
          <CollectionEmpty title="年度档案不存在或未公开">
            {Object.hasOwn(YEAR_CHRONICLE, yearKey) && onOpenTimeMachine &&
              <button type="button" onClick={() => onOpenTimeMachine(yearKey)}>读 {yearKey} 年的故事 <ArrowRight size={16} /></button>}
            <SiteLink to="/years">返回年度档案</SiteLink>
          </CollectionEmpty>
        </section>
      );
    const meta = getCuratedYear(year);
    const sortedYears = data.years.map((y) => String(y.year)).sort();
    const yearPos = sortedYears.indexOf(String(year.year));
    const prevYear = yearPos > 0 ? sortedYears[yearPos - 1] : null;
    const nextYear = yearPos >= 0 && yearPos < sortedYears.length - 1 ? sortedYears[yearPos + 1] : null;
    const yearMoments = (data.moments || []).filter((m) => String(m.date || '').startsWith(String(year.year)));
    const yearRelic = getRelicForYear(year.year);
    const featuredEvents = year.events.filter((e) => e.featured);
    const highlightEvents = (featuredEvents.length >= 3 ? featuredEvents : year.events).slice(0, 8);
    const shownEvents = showAllEvents ? year.events : highlightEvents;
    return (
      <section className="page-shell year-detail">
        <div className="exhibit-top-bar">
          <SiteLink className="back-pill-link" to="/years">← 年度档案</SiteLink>
          <div className="exhibit-top-right">
            {yearRelic ? <HiddenRelicButton exhibitId={yearRelic} soundEnabled={soundEnabled} onNotify={onNotify} /> : null}
            {meta.city ? <span className="exhibit-zone-tag" style={{ '--tag-color': meta.palette?.accent || '#dc4a2d' }}>{meta.code} · {meta.city}</span> : null}
          </div>
        </div>
        <div className="year-title" style={{ '--plate-accent': meta.palette?.accent || 'var(--accent)' }}>
          <span>{year.year}</span>
          <h1>{year.title}</h1>
          <p className="year-detail-sub">{meta.subtitle}</p>
          {meta.hook && meta.hook !== meta.subtitle ? <p className="year-detail-hook">{meta.hook}</p> : null}
          {meta.tags?.length > 0 ? (
            <div className="year-plate-tags is-large">
              {meta.tags.map((t) => (
                <em key={t}>{t}</em>
              ))}
            </div>
          ) : null}
        </div>
        <dl className="year-stats-strip" style={{ '--plate-accent': meta.palette?.accent || 'var(--accent)' }}>
          <div><dt>当年文章</dt><dd>{year.articles.length}</dd></div>
          <div><dt>时间节点</dt><dd>{year.events.length}</dd></div>
          <div><dt>年度影像</dt><dd>{year.photos.length}</dd></div>
          <div><dt>生活短记</dt><dd>{yearMoments.length}</dd></div>
        </dl>
        {year.content && (
          <section>
            <h2>这一年的重要经历</h2>
            <Markdown content={year.content} />
          </section>
        )}
        {year.events.length > 0 ? (
          <div className="year-events-head">
            <h2>{showAllEvents ? `全部 ${year.events.length} 个时间节点` : '年度重点时刻'}</h2>
            {year.events.length > highlightEvents.length ? (
              <button type="button" className="year-events-toggle" aria-expanded={showAllEvents} onClick={() => setShowAllEvents((v) => !v)}>
                {showAllEvents ? '收起，只看重点' : `展开全部 ${year.events.length} 个节点`}
                <ChevronDown size={14} className={showAllEvents ? 'is-flipped' : ''} />
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="year-events">
          {shownEvents.map((e) => (
            <SiteLink key={e.id} to={`/article/${e.articleSlug}`}>
              <time>{e.dateLabel}</time>
              <h3>{e.title}</h3>
              <p>{e.detail}</p>
            </SiteLink>
          ))}
        </div>
        {yearMoments.length > 0 ? (
          <section className="feature-section">
            <h2>当年的生活短记</h2>
            <div className="year-moments">
              {yearMoments.slice(0, 6).map((m) => (
                <article className="moment-card" key={m.id}>
                  <time>{m.date}</time>
                  <p>{m.content}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}
        {year.articles.length > 0 && <section className="feature-section">
          <h2>当时的记录</h2>
          <div className="story-grid is-balanced">
            {year.articles.map((a, idx) => (
              <StoryCard
                key={a.id}
                article={a}
                index={idx}
                variant={pickCardVariant(a)}
                spanClass={getArchiveSpan(idx, year.articles.length)}
              />
            ))}
          </div>
        </section>}
        {year.photos.length > 0 && (
          <section className="feature-section">
            <h2>年度精选影像</h2>
            <PhotoGrid photos={year.photos} />
          </section>
        )}
        <section className="reflection-note">
          <h2>今天回看</h2>
          {year.reflection ? (
            <Markdown content={year.reflection} />
          ) : (
            <p>当时的记录已经留下，新的理解，等我慢慢补上。</p>
          )}
        </section>
        <nav className="year-adjacent-nav" aria-label="相邻年份">
          {prevYear ? (
            <SiteLink to={`/year/${prevYear}`} className="year-adjacent-link is-prev">
              <small>← 上一年</small>
              <strong>{prevYear}</strong>
              <span>{YEAR_CHRONICLE[prevYear]?.subtitle || '年度档案'}</span>
            </SiteLink>
          ) : <span className="year-adjacent-link is-empty">已是最早的一年</span>}
          {nextYear ? (
            <SiteLink to={`/year/${nextYear}`} className="year-adjacent-link is-next">
              <small>下一年 →</small>
              <strong>{nextYear}</strong>
              <span>{YEAR_CHRONICLE[nextYear]?.subtitle || '年度档案'}</span>
            </SiteLink>
          ) : <span className="year-adjacent-link is-empty">未来的一年正在书写</span>}
        </nav>
      </section>
    );
  }
  if (path === '/projects')
    return (
      <section className="page-shell">
        <div className="page-title">
          <span>MADE BY PRINCE</span>
          <h1>作品与折腾</h1>
          <p>把好奇变成动手，把想法变成作品。</p>
        </div>
        <ProjectCards projects={data.projects} />
      </section>
    );
  if (path === '/trips')
    return (
      <section className="page-shell">
        <div className="page-title">
          <span>TRAVEL STORIES</span>
          <h1>旅行故事</h1>
          <p>把游记、相册和沿途的瞬间放在一起。</p>
        </div>
        <div className="story-grid">
          {data.trips.map((t) => (
            <article className="story-card" key={t.id}>
              <SiteLink to={`/trip/${t.id}`}>
                {t.imageUrl && (
                  <div className="cover-frame">
                    <img src={t.imageUrl} alt={t.title} loading="lazy" />
                  </div>
                )}
                <div className="story-card-body">
                  <small>
                    {t.date} · {t.place}
                  </small>
                  <h2>{t.title}</h2>
                  <p>{t.content.slice(0, 120)}</p>
                </div>
              </SiteLink>
            </article>
          ))}
        </div>
        {!data.trips.length && (
          <p className="feature-status">旅行故事正在整理中。</p>
        )}
      </section>
    );
  const trip = data.trips.find((t) => t.id === path.split('/').pop());
  if (!trip)
    return (
      <section className="page-shell">
        <h1>故事不存在或未公开</h1>
        <SiteLink to="/trips">返回旅行故事</SiteLink>
      </section>
    );
  return (
    <section className="page-shell">
      <SiteLink className="back-pill-link" to="/trips">← 旅行故事</SiteLink>
      <div className="page-title">
        <h1>{trip.title}</h1>
        <p>
          {trip.date} · {trip.place}
        </p>
      </div>
      <Markdown content={trip.content} />
      <section className="feature-section">
        <h2>读游记</h2>
        <div className="story-grid">
          {data.articles
            .filter((a) => trip.articleIds.includes(a.id))
            .map((a) => (
              <StoryCard key={a.id} article={a} />
            ))}
        </div>
      </section>
      <section>
        <h2>看照片</h2>
        {data.albums
          .filter((a) => trip.albumIds.includes(a.id))
          .map((a) => (
            <section className="feature-section" key={a.id}>
              <SiteLink to={`/gallery?album=${a.id}`}>
                <h3>{a.title} →</h3>
              </SiteLink>
              <PhotoGrid photos={a.photos.slice(0, 6)} />
            </section>
          ))}
      </section>
      <section className="year-events">
        {data.timeline.years
          .flatMap((y) => y.events)
          .filter((e) =>
            data.articles.some(
              (a) => a.slug === e.articleSlug && trip.articleIds.includes(a.id),
            ),
          )
          .map((e) => (
            <SiteLink key={e.id} to={`/article/${e.articleSlug}`}>
              {e.dateLabel} · {e.title}
            </SiteLink>
          ))}
      </section>
    </section>
  );
}
function ProjectCards({ projects }) {
  const spotlight = useMemo(() => createSpotlightHandlers(), []);
  return (
    <div className="project-grid">
      {projects.map((p, idx) => (
        <article
          className="project-card spotlight-card"
          key={p.id}
          style={{ '--stagger': `${Math.min(idx, 6) * 80}ms` }}
          {...spotlight}
        >
          {p.imageUrl && (
            <div className="project-frame">
              <img src={p.imageUrl} alt={p.title} loading="lazy" />
            </div>
          )}
          <h2>{p.title}</h2>
          <dl>
            <dt>为什么做</dt>
            <dd>{p.purpose}</dd>
            <dt>我做了什么</dt>
            <dd>{p.contribution}</dd>
            <dt>最终效果</dt>
            <dd>{p.outcome}</dd>
          </dl>
          {/^https?:\/\//i.test(p.url) && (
            <a href={p.url} target="_blank" rel="noreferrer">
              查看作品 <ArrowRight size={16} />
            </a>
          )}
        </article>
      ))}
      {!projects.length && <p>作品正在整理中。</p>}
    </div>
  );
}
export function ProjectsPreview() {
  const state = useLoad('/public/library');
  return (
    <section className="feature-width feature-section">
      <SectionTitle title="作品与折腾" to="/projects" />
      <Status state={state} />
      {state.data && (
        <ProjectCards projects={state.data.projects.slice(0, 2)} />
      )}
    </section>
  );
}

// Progress follows the visible portion of the story, excluding comments
// and navigation. In-page anchors and the resume action share the same offset.
function readingRange(node) {
  const header = document.querySelector('.site-header')?.offsetHeight || 0;
  const toc = window.innerWidth <= 980 ? document.querySelector('.article-toc-kicker')?.offsetHeight || 0 : 0;
  const offset = header + toc + 20;
  return {
    top: node.getBoundingClientRect().top + window.scrollY - offset,
    total: Math.max(1, node.offsetHeight - window.innerHeight + offset + 20),
  };
}

export function ReadingTools({ article, size = 0, onSize }) {
  const responses = React.useContext(ArticleResponses);
  const [percent, setPercent] = useState(0);
  const [resume, setResume] = useState(0);
  const key = `pv-reading-${article.id}`;
  useEffect(() => {
    const node = document.querySelector('.article-reading-main > .markdown');
    if (!node) return;
    try {
      const previous = JSON.parse(localStorage.getItem(key) || 'null');
      if (previous?.progress > 0.02 && previous.progress < 0.98) setResume(previous.progress);
    } catch {}
    let timer;
    let pending;
    function persist() {
      if (pending == null) return;
      try {
        localStorage.setItem(key, JSON.stringify({ progress: pending, updatedAt: Date.now() }));
      } catch {}
      pending = null;
    }
    function update(event) {
      const { top, total } = readingRange(node);
      const value = Math.min(1, Math.max(0, (window.scrollY - top) / total));
      setPercent(Math.round(value * 100));
      // Scrolling around the cover should not erase the last bookmark.
      if (event?.type !== 'scroll' || value < 0.02) return;
      // A detour to the sentence cited in the letter should not move a bookmark.
      if (node.querySelector('.astra-source')) return;
      if (value >= 0.98 && ['#astra', '#sage'].includes(window.location.hash)) return;
      pending = value;
      window.clearTimeout(timer);
      timer = window.setTimeout(persist, 250);
    }
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(node);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    window.addEventListener('pagehide', persist);
    update();
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('pagehide', persist);
      window.clearTimeout(timer);
      persist();
    };
  }, [key]);
  function continueReading() {
    clearResponseAnchor();
    const node = document.querySelector('.article-reading-main > .markdown');
    if (!node) return;
    const { top, total } = readingRange(node);
    window.scrollTo({ top: top + resume * total, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    setResume(0);
  }
  const minutes = article.readingMinutes || Math.max(1, Math.ceil(article.content.replace(/\s/g, '').length / 450));
  return (
    <>
      <div className="reading-progress" role="progressbar" aria-label="阅读进度"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <i style={{ width: `${percent}%` }} />
      </div>
      <div className="reading-toolbar">
        <span><Clock3 size={16} />约 {minutes} 分钟 · 已读 {percent}%</span>
        {responses.length > 0 && <nav className="reading-responses" aria-label="文末评注与回信">
          {responses.map(({ id, title }) => (
            <a key={id} className={`read-${id}`} href={`#${id}`} onClick={jumpToResponse}>
              {id === 'sage' ? <Feather size={15} /> : <MailOpen size={15} />}{title}
            </a>
          ))}
        </nav>}
        {onSize && <div className="reading-size" role="group" aria-label="正文字号">
          <button type="button" aria-pressed={size === 0} onClick={() => onSize(0)} aria-label="标准字号">标</button>
          <button type="button" aria-pressed={size === 1} onClick={() => onSize(1)} aria-label="大字号">大</button>
        </div>}
        {resume > 0 && (
          <button type="button" className="reading-resume" onClick={continueReading}>
            继续上次阅读（{Math.round(resume * 100)}%）
          </button>
        )}
      </div>
    </>
  );
}

export function RelatedReading({ data }) {
  return (
    <>
      <TripLinks trips={data.trips} />
      {(data.previous || data.next) && <nav className="adjacent-articles" aria-label="相邻文章">
        {data.previous ? (
          <SiteLink to={`/article/${encodeURIComponent(data.previous.slug)}`}>
            <small>上一篇</small>
            <strong>{data.previous.title}</strong>
          </SiteLink>
        ) : (
          <span />
        )}
        {data.next && (
          <SiteLink to={`/article/${encodeURIComponent(data.next.slug)}`}>
            <small>下一篇</small>
            <strong>{data.next.title}</strong>
          </SiteLink>
        )}
      </nav>}
    </>
  );
}

// Retain the public import surface for existing editor consumers.
export { AdminLibrary, ArticleOptions, BackupPanel, RevisionHistory, VisibilitySelect } from './admin/LibraryEditor.jsx';
export { DraftKeeper, discardWorkingCopy } from './admin/DraftKeeper.jsx';
