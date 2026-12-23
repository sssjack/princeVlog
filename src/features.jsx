import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  X,
  Search,
  Camera,
  Plus,
  Save,
  Download,
  Clock3,
  Sparkles,
  Shuffle,
  History,
  MapPin,
  ChevronDown,
  FlipHorizontal2,
  Map as MapIcon,
} from 'lucide-react';
import './features.css';
import { createSpotlightHandlers, createTiltHandlers, useReveal } from './motion.js';
import { YEAR_CHRONICLE, getCuratedArticle, getCuratedYear } from './island/yearChronicle.js';
import { ISLAND_ZONES } from './island/config.js';
import { HiddenRelicButton } from './island/HiddenRelicButton.jsx';
import { getRelicForYear, useRecentReads, useTreasureGame } from './island/treasure.js';
import { MuseumRadio } from './island/MuseumRadio.jsx';
import { DailyExhibit } from './island/DailyExhibit.jsx';
import { RelicShowcase } from './island/RelicShowcase.jsx';
import lighthouse from './assets/time-voyage.webp';
import './homeHall.css';

function goToRoute(to) {
  window.history.pushState(null, '', `${BASE}${to}`);
  const popEvent = typeof PopStateEvent === 'function' ? new PopStateEvent('popstate') : new Event('popstate');
  window.dispatchEvent(popEvent);
  window.scrollTo?.({ top: 0, behavior: 'smooth' });
}

/** Orphan-free spans for a 6-column grid: 3 per row, remainder 1 -> full-width, remainder 2 -> halves. */
export function getArchiveSpan(idx, total) {
  const rem = total % 3;
  if (rem === 1 && idx === total - 1) return 'span-6';
  if (rem === 2 && idx >= total - 2) return 'span-3';
  return 'span-2';
}

function pickCardVariant(article) {
  const meta = getCuratedArticle(article);
  if (meta.isAnnual) return 'annual';
  if (article.coverUrl) return 'photo';
  return 'manuscript';
}

const ARCHIVE_THEMES = [
  { id: 'shenzhen', label: '深漂三部曲', re: /深圳|深漂|南下|南方/ },
  { id: 'degree', label: '学历长征', re: /自考|学历|本科|学位|学士|毕业/ },
  { id: 'code', label: '转行与技术', re: /代码|程序员|编程|Python|Java|转行|服务器|网站|ThinkPad/i },
  { id: 'home', label: '归乡与出发', re: /威海|济南|返威|回威海|返乡|告别/ },
];

function articleThemeText(article) {
  const meta = getCuratedArticle(article);
  return [article.title, article.subtitle, article.excerpt, meta.subtitle, meta.hook, (meta.tags || []).join(' '), meta.city]
    .filter(Boolean)
    .join(' ');
}

const BASE = (import.meta.env.BASE_URL || '/princevlog/').replace(/\/$/, '');
export async function request(endpoint, options = {}) {
  const form = options.body instanceof FormData;
  const response = await fetch(`${BASE}/api${endpoint}`, {
    credentials: 'include',
    ...options,
    headers: form ? {} : { 'Content-Type': 'application/json' },
    body: options.body
      ? form
        ? options.body
        : JSON.stringify(options.body)
      : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '请求失败，请重试');
  return result;
}
function useLoad(endpoint) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let alive = true;
    setState({ loading: true });
    request(endpoint)
      .then((data) => alive && setState({ data }))
      .catch((e) => alive && setState({ error: e.message }));
    return () => {
      alive = false;
    };
  }, [endpoint]);
  return state;
}
function Status({ state }) {
  return state.loading ? (
    <p role="status" className="feature-status">
      正在整理记录…
    </p>
  ) : state.error ? (
    <p role="alert" className="feature-status">
      {state.error}
    </p>
  ) : null;
}
function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useReveal(delay);
  return (
    <Tag ref={ref} className={`reveal ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

export function SiteLink({ to, children, className = '', onClick, ...rest }) {
  const href = `${BASE}${to}`;
  function handleClick(event) {
    if (onClick) onClick(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      rest.target === '_blank' ||
      typeof to !== 'string' ||
      !to.startsWith('/') ||
      to.startsWith('//')
    ) {
      return;
    }
    event.preventDefault();
    window.history.pushState(null, '', href);
    const popEvent = typeof PopStateEvent === 'function' ? new PopStateEvent('popstate') : new Event('popstate');
    window.dispatchEvent(popEvent);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }
  return (
    <a className={className} href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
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

export function Cover({ article, detail = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [article.coverUrl]);
  const annual = /年终|年度|这一年|year-review/.test(
    `${article.title} ${article.slug}`,
  );
  const technical = /技术|编程|开发|Java/i.test(article.categoryName || '');
  const meta = getCuratedArticle(article);
  if (article.coverUrl && !failed && !annual && !technical)
    return (
      <div className={`cover-frame ${detail ? 'is-detail' : ''}`}>
        <img
          className="story-cover"
          src={article.coverUrl}
          alt={article.title}
          loading={detail ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
        />
      </div>
    );
  const eraStyle = meta.palette
    ? {
        '--era-bg': meta.palette.bg,
        '--era-bg2': meta.palette.bg2,
        '--era-ink': meta.palette.ink,
        '--era-accent': meta.palette.accent,
        '--era-tag-bg': meta.palette.tagBg,
      }
    : undefined;
  return (
    <div
      className={`type-cover ${annual ? 'annual' : 'textual'} ${detail ? 'is-detail' : ''}`}
      data-motif={meta.motif || 'grid'}
      style={eraStyle}
      aria-hidden="true"
    >
      <span className="cover-orbit" />
      <span className="cover-shine" />
      <div className="cover-head-row">
        <span className="cover-tag">
          {annual ? `${meta.code} · ${meta.era}` : article.categoryName || '生活与思考'}
        </span>
        {meta.city ? <span className="cover-city">{meta.city}</span> : null}
      </div>
      <strong>
        {annual
          ? article.year || article.title.match(/20\d{2}/)?.[0]
          : article.title}
      </strong>
      <small>
        {annual ? `MUSEUM OF MY LIFE · ${meta.yearKey || 'ARCHIVE'}` : 'PRINCE · NOTES & IDEAS'}
      </small>
    </div>
  );
}
export function StoryCard({ article, index = 0, variant = '', spanClass = '', exhibitCode = '' }) {
  const tilt = useMemo(() => createTiltHandlers(3.2), []);
  const meta = getCuratedArticle(article, index);
  const accentStyle = meta.palette
    ? { '--card-accent': meta.palette.accent, '--card-tag-bg': meta.palette.tagBg }
    : undefined;
  return (
    <article
      className={`story-card tilt-card spotlight-card ${variant ? `variant-${variant}` : ''} ${spanClass}`}
      data-exhibit={exhibitCode || undefined}
      style={{ '--stagger': `${Math.min(index, 6) * 60}ms`, ...accentStyle }}
      {...tilt}
    >
      <span className="tilt-glare" aria-hidden="true" />
      <SiteLink to={`/article/${article.slug}`}>
        <Cover article={article} />
        <div className="story-card-body">
          <small className="story-card-kicker">
            <span>{meta.code}</span>
            <i>·</i>
            <span>{article.categoryName}</span>
            {article.year ? (
              <>
                <i>·</i>
                <span>{article.year}</span>
              </>
            ) : null}
          </small>
          <h3>{article.title}</h3>
          {meta.subtitle && meta.isAnnual ? (
            <div className="story-card-subtitle">{meta.subtitle}</div>
          ) : null}
          <p>{meta.hook}</p>
          {meta.isAnnual && meta.tags.length > 0 ? (
            <div className="story-card-tags" aria-label="年度标志事件">
              {meta.tags.slice(0, 3).map((tag) => (
                <em key={tag}>{tag}</em>
              ))}
            </div>
          ) : null}
          <span className="story-card-foot">
            {article.readingMinutes || 1} 分钟阅读
            <ArrowRight size={14} className="story-card-arrow" aria-hidden="true" />
          </span>
        </div>
      </SiteLink>
    </article>
  );
}

export function HomeExperience({
  children,
  heroSlot = null,
  onOpenCodex,
  onLocateZone,
  onActiveZoneChange,
  onOpenTimeMachine,
  onOpenStory,
  onLibraryReady,
}) {
  const state = useLoad('/public/library');
  const bootstrap = useLoad('/public/bootstrap');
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

  if (!state.data || !bootstrap.data)
    return (
      <div className="home feature-home">
        {heroSlot}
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
      {heroSlot}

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
            <h1 className="hero-stagger-2">{settings.heroTitle || '写代码，也记录生活。'}</h1>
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
              const cover = album.coverUrl || album.photos[0]?.imageUrl;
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

export function SearchArticles({ soundEnabled = false, onNotify } = {}) {
  const initial = new URLSearchParams(window.location.search);
  const [filters, setFilters] = useState({
    search: initial.get('search') || '',
    year: initial.get('year') || '',
    category: initial.get('category') || '',
  });
  const [query, setQuery] = useState(initial.toString());
  const [activeTheme, setActiveTheme] = useState('');
  const state = useLoad(`/public/articles?${query}`);
  const recent = useRecentReads();
  function apply(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    const next = params.toString();
    setQuery(next);
    window.history.replaceState(
      {},
      '',
      `${BASE}/articles${next ? `?${next}` : ''}`,
    );
  }
  function clear() {
    setFilters({ search: '', year: '', category: '' });
    setQuery('');
    setActiveTheme('');
    window.history.replaceState({}, '', `${BASE}/articles`);
  }
  const allArticles = state.data?.articles || [];
  const themeCounts = ARCHIVE_THEMES.map((t) => ({
    ...t,
    count: allArticles.filter((a) => t.re.test(articleThemeText(a))).length,
  })).filter((t) => t.count >= 2);
  const themeDef = ARCHIVE_THEMES.find((t) => t.id === activeTheme);
  const visibleArticles = themeDef ? allArticles.filter((a) => themeDef.re.test(articleThemeText(a))) : allArticles;
  const storylineYears = Object.keys(YEAR_CHRONICLE).sort();

  function readRandom() {
    const pool = visibleArticles.length ? visibleArticles : allArticles;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onNotify?.(`岛岛替你抽中了《${pick.title}》，祝阅读愉快！`, 3600);
    goToRoute(`/article/${pick.slug}`);
  }

  return (
    <section className="page-shell">
      <div className="exhibit-top-bar">
        <SiteLink className="back-pill-link" to="/">← 返回人生群岛</SiteLink>
        <span className="exhibit-zone-tag" style={{ '--tag-color': '#15803d' }}>EX-02 · THOUGHT FOREST</span>
      </div>
      <div className="page-title">
        <span>READ & REMEMBER · 思想标本馆</span>
        <h1>文字档案</h1>
        <p>每篇年度长信都配有专属色标、副标题与标志性事件；用一个词、一年时光，找回当时的故事。</p>
      </div>
      <form className="article-filters" onSubmit={apply}>
        <label className="search-field">
          关键词
          <input
            type="search"
            placeholder="搜索标题、摘要和正文"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </label>
        <label>
          年份
          <select
            value={filters.year}
            onChange={(e) => setFilters({ ...filters, year: e.target.value })}
          >
            <option value="">全部年份</option>
            {state.data?.years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label>
          分类
          <select
            value={filters.category}
            onChange={(e) =>
              setFilters({ ...filters, category: e.target.value })
            }
          >
            <option value="">全部分类</option>
            {state.data?.categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <button className="solid-link" type="submit">
          <Search size={17} />
          查找
        </button>
        <button type="button" onClick={clear}>
          重置
        </button>
      </form>
      <Status state={state} />
      {state.data && (
        <>
          <nav className="archive-storyline" aria-label="年度故事线">
            <span className="archive-storyline-label"><History size={13} /> 年度故事线</span>
            <div className="archive-storyline-track">
              {storylineYears.map((y) => {
                const meta = YEAR_CHRONICLE[y];
                return (
                  <SiteLink
                    key={y}
                    to={`/year/${y}`}
                    className="storyline-node"
                    style={{ '--node-accent': meta.palette?.accent || 'var(--accent)' }}
                    title={meta.subtitle}
                  >
                    <i aria-hidden="true" />
                    <strong>{y}</strong>
                    <small>{meta.era.split(' · ')[1] || meta.era}</small>
                  </SiteLink>
                );
              })}
            </div>
            <SiteLink className="archive-years-link" to="/years">年度档案总览 →</SiteLink>
          </nav>

          {themeCounts.length > 0 ? (
            <div className="archive-themes" role="group" aria-label="主题关联线索">
              <span className="archive-themes-label">主题关联线索</span>
              {themeCounts.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`archive-theme-pill ${activeTheme === t.id ? 'active' : ''}`}
                  aria-pressed={activeTheme === t.id}
                  onClick={() => setActiveTheme((cur) => (cur === t.id ? '' : t.id))}
                >
                  {t.label} <em>{t.count}</em>
                </button>
              ))}
            </div>
          ) : null}

          {recent.items.length > 0 ? (
            <div className="archive-recent" aria-label="最近阅读">
              <span className="archive-recent-label"><Clock3 size={13} /> 最近阅读</span>
              <div className="archive-recent-list">
                {recent.items.slice(0, 4).map((item) => (
                  <SiteLink key={item.slug} to={`/article/${item.slug}`} className="archive-recent-item">
                    {item.year ? <small>{item.year}</small> : null}
                    <span>{item.title}</span>
                  </SiteLink>
                ))}
              </div>
              <button type="button" className="archive-recent-clear" onClick={recent.clear}>清空记录</button>
            </div>
          ) : null}

          <div className="archive-result-bar">
            <p aria-live="polite">
              找到 {visibleArticles.length} 篇文章
              {themeDef ? <span className="archive-theme-note"> · 主题「{themeDef.label}」</span> : null}
            </p>
            <div className="archive-result-actions">
              {allArticles.length > 0 ? (
                <button type="button" className="archive-random-btn" onClick={readRandom}>
                  <Shuffle size={14} /> 随机读一篇
                </button>
              ) : null}
              <HiddenRelicButton exhibitId="hidden-notebook" soundEnabled={soundEnabled} onNotify={onNotify} />
            </div>
          </div>
          <div className="story-grid is-balanced">
            {visibleArticles.map((a, idx) => (
              <StoryCard
                key={a.id}
                article={a}
                index={idx}
                variant={pickCardVariant(a)}
                spanClass={getArchiveSpan(idx, visibleArticles.length)}
                exhibitCode={`EXH-${String(idx + 1).padStart(3, '0')}`}
              />
            ))}
          </div>
          {!visibleArticles.length && (
            <div className="museum-empty-state">
              <strong>这个展柜暂时是空的</strong>
              <p className="feature-status">没有匹配的文章，试试减少筛选条件。</p>
            </div>
          )}
        </>
      )}
    </section>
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
          touch.current = [e.touches[0].clientX, e.touches[0].clientY];
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current[0];
          const dy = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy))
            move(dx > 0 ? -1 : 1);
          touch.current = null;
        }}
      >
        <img src={photo.imageUrl} alt={photo.title || '生活照片'} />
        <figcaption>
          <strong>{photo.title}</strong>
          <p>{photo.caption}</p>
          <span>
            {photo.shotAt} · {index + 1} / {photos.length}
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
              <img
                src={p.imageUrl}
                alt={p.title}
                loading="lazy"
                decoding="async"
              />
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
export function GalleryExperience({ soundEnabled = false, onNotify } = {}) {
  const state = useLoad('/public/library');
  const albumId = new URLSearchParams(window.location.search).get('album');
  const [mode, setMode] = useState('folder');
  if (!state.data) return <Status state={state} />;
  const { albums, trips } = state.data;
  const selected = albums.find((a) => a.id === albumId);
  if (albumId && !selected)
    return (
      <section className="page-shell">
        <h1>相册不存在或未公开</h1>
        <SiteLink to="/gallery">返回全部相册</SiteLink>
      </section>
    );
  const photos = selected?.photos || albums.flatMap((a) => a.photos);
  const groups = Object.groupBy
    ? Object.groupBy(photos, (p) => p.shotAt)
    : photos.reduce((out, p) => {
        (out[p.shotAt] ||= []).push(p);
        return out;
      }, {});
  return (
    <section className="page-shell">
      <div className="exhibit-top-bar">
        <SiteLink className="back-pill-link" to="/">← 返回人生群岛</SiteLink>
        <span className="exhibit-zone-tag" style={{ '--tag-color': '#0284c7' }}>EX-03 · MEMORY BAY</span>
      </div>
      <div className="page-title">
        <span>ALONG THE WAY · 生活切片展</span>
        <h1>{selected?.title || '生活相册'}</h1>
        <p>{selected?.description || '点击一本相册，走进一段回忆。'}</p>
      </div>
      {selected ? (
        <>
          <SiteLink className="back-pill-link" to="/gallery">← 全部相册</SiteLink>
          <PhotoGrid photos={photos} />
          {!photos.length && <p>这个相册暂时没有照片。</p>}
          <TripLinks
            trips={trips.filter((t) => t.albumIds.includes(selected.id))}
          />
        </>
      ) : (
        <>
          <div className="gallery-toolbar-row">
            <div className="segmented">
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
            <HiddenRelicButton exhibitId="mini-camera" soundEnabled={soundEnabled} onNotify={onNotify} />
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
                    <img
                      src={a.coverUrl || a.photos[0]?.imageUrl}
                      alt={a.title}
                      loading="lazy"
                    />
                  </span>
                  <h2>{a.title}</h2>
                  <p>{a.description}</p>
                  <small>{a.photos.length} 张照片</small>
                </SiteLink>
              ))}
            </div>
          ) : (
            Object.keys(groups)
              .sort()
              .reverse()
              .map((day) => (
                <section key={day} className="feature-section">
                  <h2>{day}</h2>
                  <PhotoGrid photos={groups[day]} />
                </section>
              ))
          )}
          {!albums.length && <p>相册正在整理中。</p>}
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
        <label className="month-filter">
          按月份查看
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="">所有月份</option>
            {months.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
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
        {!months.length && (
          <div className="museum-empty-state">
            <strong>这个展厅还在整理中</strong>
            <p className="feature-status">第一条短记，留给下一个想记录的瞬间。</p>
          </div>
        )}
      </section>
    );
  }
  if (path === '/years')
    return (
      <section className="page-shell">
        <div className="exhibit-top-bar">
          <SiteLink className="back-pill-link" to="/">← 返回人生群岛</SiteLink>
          <span className="exhibit-zone-tag" style={{ '--tag-color': '#dc4a2d' }}>EX-01 · TIME LIGHTHOUSE</span>
        </div>
        <div className="page-title">
          <span>YEARBOOK · 人生时间长廊</span>
          <h1>年度档案</h1>
          <p>留住当时的自己，也写下今天的新理解。</p>
        </div>
        <div className="gallery-toolbar-row">
          <div className="years-toolbar-left">
            {onOpenTimeMachine ? (
              <button type="button" className="solid-link tm-launch-btn" onClick={onOpenTimeMachine}>
                <History size={16} /> 启动时间机器
              </button>
            ) : null}
            <SiteLink className="quiet-link" to="/timeline">完整时间轴与 AI 复盘 →</SiteLink>
          </div>
          <HiddenRelicButton exhibitId="mist-key" soundEnabled={soundEnabled} onNotify={onNotify} />
        </div>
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
        {!data.years.length && <p>年度档案正在整理中。</p>}
      </section>
    );
  if (path.startsWith('/year/')) {
    const year = data.years.find((y) => y.year === path.split('/').pop());
    if (!year)
      return (
        <section className="page-shell">
          <h1>年度档案不存在或未公开</h1>
          <SiteLink to="/years">返回年度档案</SiteLink>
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
        <section className="feature-section">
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
        </section>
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

export function ReadingTools({ article }) {
  const [progress, setProgress] = useState(0);
  const [resume, setResume] = useState(0);
  const saved = useRef(0);
  const ready = useRef(false);
  const key = `pv-reading-${article.id}`;
  useEffect(() => {
    try {
      const previous = JSON.parse(localStorage.getItem(key) || 'null');
      if (previous?.progress > 0.02 && previous.progress < 0.98)
        setResume(previous.progress);
    } catch {}
    const update = () => {
      const node = document.querySelector('.article-reading-main > .markdown');
      if (!node) return;
      const top = node.getBoundingClientRect().top + window.scrollY;
      const total = Math.max(1, node.offsetHeight - window.innerHeight + 160);
      const value = Math.min(
        1,
        Math.max(0, (window.scrollY - top + 120) / total),
      );
      setProgress(value);
      saved.current = value;
      if (ready.current) {
        try {
          localStorage.setItem(
            key,
            JSON.stringify({ progress: value, updatedAt: Date.now() }),
          );
        } catch {}
      }
    };
    const mark = () => {
      ready.current = true;
    };
    window.addEventListener('wheel', mark, { passive: true });
    window.addEventListener('touchmove', mark, { passive: true });
    window.addEventListener('keydown', mark);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      window.removeEventListener('wheel', mark);
      window.removeEventListener('touchmove', mark);
      window.removeEventListener('keydown', mark);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [key]);
  function continueReading() {
    const node = document.querySelector('.article-reading-main > .markdown');
    if (!node) return;
    ready.current = true;
    window.scrollTo({
      top:
        node.getBoundingClientRect().top +
        window.scrollY -
        120 +
        resume * Math.max(1, node.offsetHeight - window.innerHeight + 160),
      behavior: 'smooth',
    });
    setResume(0);
  }
  return (
    <>
      <div
        className="reading-progress"
        role="progressbar"
        aria-label="阅读进度"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <i style={{ width: `${progress * 100}%` }} />
      </div>
      <div className="reading-toolbar">
        <span>
          <Clock3 size={16} />约{' '}
          {Math.max(1, Math.ceil(article.content.length / 450))} 分钟阅读 · 已读{' '}
          {Math.round(progress * 100)}%
        </span>
        {resume > 0 && (
          <button onClick={continueReading}>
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
      <nav className="adjacent-articles" aria-label="相邻文章">
        {data.previous ? (
          <SiteLink to={`/article/${data.previous.slug}`}>
            <small>上一篇</small>
            <strong>{data.previous.title}</strong>
          </SiteLink>
        ) : (
          <span />
        )}
        {data.next && (
          <SiteLink to={`/article/${data.next.slug}`}>
            <small>下一篇</small>
            <strong>{data.next.title}</strong>
          </SiteLink>
        )}
      </nav>
    </>
  );
}

export function VisibilitySelect({ value, onChange }) {
  return (
    <label>
      可见范围
      <select
        value={value || 'private'}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="private">仅自己可见</option>
        <option value="public">公开</option>
      </select>
    </label>
  );
}
export function ArticleOptions({ form, setForm }) {
  return (
    <div className="extra-fields">
      <VisibilitySelect
        value={form.visibility}
        onChange={(visibility) => setForm({ ...form, visibility })}
      />
      <label>
        归档年份
        <input
          type="number"
          min="1900"
          max="2099"
          value={form.year || ''}
          placeholder="自动识别"
          onChange={(e) => setForm({ ...form, year: e.target.value })}
        />
      </label>
    </div>
  );
}

// Autosaves a separate working copy; never publishes or modifies the public article.
const draftQueues = new Map();
const completedDrafts = new Set();
export async function discardWorkingCopy(key) {
  completedDrafts.add(key);
  await (draftQueues.get(key) || Promise.resolve()).catch(() => {});
  await request(`/admin/drafts/${key}`, {
    method: 'PUT',
    body: { form: null },
  });
}
export function DraftKeeper({ draftKey, form, onRestore, savedSignal = 0 }) {
  const [recovery, setRecovery] = useState(null);
  const [message, setMessage] = useState('');
  const initial = useRef(JSON.stringify(form));
  const formRef = useRef(form);
  formRef.current = form;
  const chain = useRef(Promise.resolve());
  useEffect(() => {
    completedDrafts.delete(draftKey);
    let alive = true;
    request(`/admin/drafts/${draftKey}`)
      .then(({ draft }) => {
        if (
          alive &&
          draft?.form &&
          JSON.stringify(draft.form) !== initial.current
        )
          setRecovery(draft);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [draftKey]);
  useEffect(() => {
    const serialized = JSON.stringify(form);
    if (serialized === initial.current) return;
    setMessage('正在保存工作副本…');
    const timer = setTimeout(() => {
      chain.current = chain.current
        .catch(() => {})
        .then(
          () =>
            !completedDrafts.has(draftKey) &&
            request(`/admin/drafts/${draftKey}`, {
              method: 'PUT',
              body: { form },
            }),
        );
      draftQueues.set(draftKey, chain.current);
      chain.current
        .then(() => setMessage('工作副本已自动保存，尚未发布'))
        .catch(() => setMessage('自动保存失败，请手动保存或稍后重试'));
    }, 900);
    return () => clearTimeout(timer);
  }, [form, draftKey, savedSignal]);
  useEffect(
    () => () => {
      if (
        !completedDrafts.has(draftKey) &&
        JSON.stringify(formRef.current) !== initial.current
      ) {
        chain.current = chain.current
          .catch(() => {})
          .then(
            () =>
              !completedDrafts.has(draftKey) &&
              request(`/admin/drafts/${draftKey}`, {
                method: 'PUT',
                body: { form: formRef.current },
              }),
          )
          .catch(() => {});
        draftQueues.set(draftKey, chain.current);
      }
    },
    [draftKey],
  );
  return (
    <div className="draft-notice">
      <span role="status">{message || '编辑时自动保存独立工作副本'}</span>
      {recovery && (
        <div>
          发现 {new Date(recovery.updatedAt).toLocaleString('zh-CN')}{' '}
          的工作副本。
          <button
            type="button"
            onClick={() => {
              onRestore(recovery.form);
              setRecovery(null);
            }}
          >
            恢复到编辑器
          </button>
          <button type="button" onClick={() => setRecovery(null)}>
            暂不恢复
          </button>
        </div>
      )}
    </div>
  );
}
export function RevisionHistory({ articleId, onRestore }) {
  const [revisions, setRevisions] = useState(null);
  const [error, setError] = useState('');
  if (!articleId) return null;
  return (
    <details
      className="revision-history"
      onToggle={(e) => {
        if (e.currentTarget.open)
          request(`/admin/articles/${articleId}/revisions`)
            .then((r) => setRevisions(r.revisions))
            .catch((e) => setError(e.message));
      }}
    >
      <summary>修改历史（保留最近 50 版）</summary>
      {error && <p role="alert">{error}</p>}
      {revisions?.length === 0 && <p>保存修改后会保留上一版本。</p>}
      {revisions?.map((r) => (
        <div key={r.revisionId}>
          <span>
            {new Date(r.savedAt).toLocaleString('zh-CN')} · {r.title}
          </span>
          <button type="button" onClick={() => onRestore(r)}>
            载入此版本
          </button>
        </div>
      ))}
    </details>
  );
}

const TITLES = {
  moments: '此刻短记',
  years: '年度档案',
  projects: '作品与折腾',
  trips: '旅行故事',
};
function emptyEntry() {
  return {
    title: '',
    content: '',
    date: new Date().toISOString().slice(0, 10),
    year: String(new Date().getFullYear()),
    imageUrl: '',
    theme: '',
    reflection: '',
    purpose: '',
    contribution: '',
    outcome: '',
    url: '',
    place: '',
    visibility: 'private',
    status: 'draft',
    articleIds: [],
    albumIds: [],
    photoIds: [],
  };
}
export function AdminLibrary({ notify, onChanged } = {}) {
  const [kind, setKind] = useState('moments');
  const [entries, setEntries] = useState([]);
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const sources = useLoad('/admin/articles');
  const albums = useLoad('/admin/albums');
  useEffect(() => {
    let alive = true;
    setEntries([]);
    request(`/admin/content/${kind}`)
      .then((r) => alive && setEntries(r.entries))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [kind, refresh]);
  function field(key, label, type = 'text') {
    return (
      <label key={key}>
        {label}
        {type === 'textarea' ? (
          <textarea
            rows={4}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        ) : (
          <input
            type={type}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            required={
              ['date', 'year'].includes(key) ||
              (key === 'title' && kind !== 'moments')
            }
          />
        )}
      </label>
    );
  }
  function selection(key, label, items) {
    return (
      <fieldset className="relation-picker">
        <legend>{label}</legend>
        {items.map((item) => (
          <label key={item.id}>
            <input
              type="checkbox"
              checked={form[key].includes(item.id)}
              onChange={(e) =>
                setForm({
                  ...form,
                  [key]: e.target.checked
                    ? [...form[key], item.id]
                    : form[key].filter((id) => id !== item.id),
                })
              }
            />
            {item.title}
            {item.visibility === 'private' ? '（私密）' : ''}
          </label>
        ))}
        {!items.length && <p>暂无可关联内容</p>}
      </fieldset>
    );
  }
  async function save(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await request(`/admin/content/${kind}${form.id ? `/${form.id}` : ''}`, {
        method: form.id ? 'PUT' : 'POST',
        body: form,
      });
      await discardWorkingCopy(`${kind}-${form.id || 'new'}`);
      setForm(null);
      setRefresh((n) => n + 1);
      notify?.(`已保存${TITLES[kind]}记录`, 'success');
      onChanged?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const result = await request('/admin/uploads', {
        method: 'POST',
        body: data,
      });
      setForm((current) => ({ ...current, imageUrl: result.url }));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const visibleEntries = entries.filter((entry) => {
    if (statusFilter === 'published' && entry.status !== 'published') return false;
    if (statusFilter === 'draft' && entry.status !== 'draft') return false;
    if (statusFilter === 'public' && entry.visibility !== 'public') return false;
    if (statusFilter === 'private' && entry.visibility === 'public') return false;
    const q = search.trim().toLowerCase();
    if (q && !`${entry.title || ''} ${entry.content || ''} ${entry.place || ''} ${entry.theme || ''} ${entry.date || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <section className="admin-section">
      <header>
        <span>Admin · Life Library</span>
        <h1>生活内容</h1>
        <p>整理此刻短记、年度档案、作品折腾与旅行故事。私密内容仅在后台可见。</p>
      </header>
      <div className="library-tabs">
        {Object.entries(TITLES).map(([k, title]) => (
          <button
            type="button"
            key={k}
            className={kind === k ? 'active' : ''}
            onClick={() => {
              setKind(k);
              setForm(null);
              setSearch('');
              setStatusFilter('all');
              setError('');
            }}
          >
            {title}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="studio-error-banner">
          {error}
        </p>
      )}
      {!form ? (
        <>
          <div className="admin-toolbar">
            <div>
              <span>显示 {visibleEntries.length} / {entries.length} 条{TITLES[kind]}</span>
            </div>
            <div className="admin-toolbar-actions">
              <button
                type="button"
                className="admin-primary-button"
                onClick={() => setForm(emptyEntry())}
              >
                <Plus size={17} />
                新增{TITLES[kind]}
              </button>
            </div>
          </div>

          <div className="studio-filter-bar">
            <div className="studio-search-box">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`搜索${TITLES[kind]}标题、正文、地点或日期…`}
                style={{ paddingLeft: 12 }}
              />
            </div>
            <select aria-label="按状态筛选生活内容" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">全部状态</option>
              <option value="published">已发布</option>
              <option value="draft">草稿</option>
              <option value="public">公开可见</option>
              <option value="private">仅自己可见</option>
            </select>
          </div>

          <div className="admin-list">
            {visibleEntries.map((entry) => (
              <div className="admin-row" key={entry.id}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  {entry.imageUrl ? (
                    <img
                      src={entry.imageUrl}
                      alt={entry.title || '配图'}
                      style={{ width: 48, height: 48, borderRadius: 8, objectFit: 'cover', flexShrink: 0, border: '1px solid var(--studio-border)' }}
                    />
                  ) : null}
                  <div style={{ minWidth: 0 }}>
                    <strong>{entry.title || entry.content.slice(0, 48)}</strong>
                    <div className="studio-article-badges" style={{ marginTop: 6 }}>
                      <span className="studio-badge">{entry.date}</span>
                      {entry.place ? <span className="studio-badge">{entry.place}</span> : null}
                      <span className={`studio-badge ${entry.status === 'published' ? 'is-pub' : 'is-draft'}`}>
                        {entry.status === 'draft' ? '草稿' : '已发布'}
                      </span>
                      <span className={`studio-badge ${entry.visibility === 'public' ? 'is-pub' : 'is-private'}`}>
                        {entry.visibility === 'public' ? '公开' : '仅自己'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="studio-row-actions">
                  <button
                    type="button"
                    className="studio-icon-btn"
                    onClick={() => setForm({ ...emptyEntry(), ...entry })}
                  >
                    编辑
                  </button>
                  <button
                    type="button"
                    className="studio-icon-btn is-danger"
                    onClick={async () => {
                      if (!window.confirm('确定删除这条记录？建议先导出备份。'))
                        return;
                      try {
                        await request(`/admin/content/${kind}/${entry.id}`, {
                          method: 'DELETE',
                        });
                        setRefresh((n) => n + 1);
                        notify?.('已删除该条生活记录', 'info');
                        onChanged?.();
                      } catch (e) {
                        setError(e.message);
                      }
                    }}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
            {!visibleEntries.length && (
              <div className="empty-state">暂无记录，点击右上角新增开始整理。</div>
            )}
          </div>
        </>
      ) : (
        <form className="admin-form library-editor" onSubmit={save} style={{ maxWidth: '100%' }}>
          <DraftKeeper
            key={`${kind}-${form.id || 'new'}`}
            draftKey={`${kind}-${form.id || 'new'}`}
            form={form}
            onRestore={setForm}
          />
          {field('title', kind === 'moments' ? '标题（可选）' : '标题')}
          {field('date', '记录日期', 'date')}
          {kind === 'years' && field('year', '年份', 'number')}
          {kind === 'trips' && field('place', '地点')}
          {kind === 'years' && field('theme', '一句年度主题')}
          {field(
            'content',
            kind === 'years'
              ? '重要经历（支持 Markdown）'
              : kind === 'moments'
                ? '写下此刻'
                : '介绍（支持 Markdown）',
            'textarea',
          )}
          {kind === 'years' &&
            field('reflection', '今天回看（支持 Markdown）', 'textarea')}
          {kind === 'projects' && (
            <>
              {field('purpose', '为什么做', 'textarea')}
              {field('contribution', '我做了什么', 'textarea')}
              {field('outcome', '最终效果', 'textarea')}
              {field('url', '作品链接', 'url')}
            </>
          )}
          {field('imageUrl', '配图地址')}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label className="file-button">
              上传配图
              <input type="file" accept="image/*" onChange={upload} />
            </label>
            {form.imageUrl ? (
              <div className="studio-cover-preview" style={{ flex: 1 }}>
                <img src={form.imageUrl} alt="配图预览" />
                <button type="button" className="studio-chip-btn" onClick={() => setForm((c) => ({ ...c, imageUrl: '' }))}>
                  清除配图
                </button>
              </div>
            ) : null}
          </div>
          <div className="extra-fields">
            <VisibilitySelect
              value={form.visibility}
              onChange={(visibility) => setForm({ ...form, visibility })}
            />
            <label>
              状态
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="draft">草稿</option>
                <option value="published">发布</option>
              </select>
            </label>
          </div>
          {['years', 'trips'].includes(kind) && (
            <>
              {selection(
                'articleIds',
                '关联文章',
                sources.data?.articles || [],
              )}
              {selection('albumIds', '关联相册', albums.data?.albums || [])}
            </>
          )}
          {kind === 'years' &&
            selection(
              'photoIds',
              '精选照片（也可以直接关联整本相册）',
              albums.data?.albums.flatMap((a) => a.photos) || [],
            )}
          <div className="modal-actions">
            <button type="button" className="admin-secondary-button" onClick={() => setForm(null)}>
              返回列表
            </button>
            <button
              type="submit"
              disabled={busy}
              className="admin-primary-button"
            >
              <Save size={17} />
              {busy ? '正在保存…' : '保存记录'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
export function BackupPanel() {
  return (
    <section className="backup-panel">
      <h2>导出完整备份</h2>
      <p>
        包含文章、短记、年度档案、作品、旅行、修改历史、工作副本和上传的照片。请保存在自己的设备中。
      </p>
      <a className="admin-primary-button" href={`${BASE}/api/admin/backup`}>
        <Download size={18} />
        下载备份（.tar.gz）
      </a>
      <p>
        恢复时将 data.json 与 uploads
        目录放回服务端数据目录；覆盖前请先保留现有备份。
      </p>
    </section>
  );
}
