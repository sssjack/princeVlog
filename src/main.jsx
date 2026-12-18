import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  ArrowUp,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Compass,
  Edit3,
  Eye,
  Feather,
  FileText,
  Folder,
  Github,
  Headphones,
  Home,
  ImagePlus,
  Layers,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Moon,
  Palette,
  Plus,
  Reply,
  Save,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Stamp,
  Star,
  Sun,
  Ticket,
  Trash2,
  Upload,
  UserRound,
  X
} from 'lucide-react';
import './styles.css';
import './public.css';
import { discardWorkingCopy, HomeExperience, SearchArticles, GalleryExperience, LibraryPage, Cover, ProjectsPreview, ReadingTools, RelatedReading, SiteLink, AdminLibrary, BackupPanel, DraftKeeper, RevisionHistory, ArticleOptions, VisibilitySelect } from './features.jsx';
import './island/island.css';
import './island/atelier.css';
import { createTiltHandlers } from './motion.js';
import { IslandViewport } from './island/IslandViewport.jsx';
import { ZoneTransition } from './island/ZoneTransition.jsx';
import { TreasureCodexModal, VisitorTicketModal } from './island/TreasureDrawer.jsx';
import { BazaarPage } from './island/BazaarPage.jsx';
import { MistVaultPage } from './island/MistVaultPage.jsx';
import { HiddenRelicButton } from './island/HiddenRelicButton.jsx';
import { MiniIslandMap } from './island/MiniIslandMap.jsx';
import { TimeMachineModal } from './island/TimeMachineModal.jsx';
import { CommandPalette } from './island/CommandPalette.jsx';
import { SoundscapeModal } from './island/SoundscapeDock.jsx';
import { PassportModal, recordZoneStamp } from './island/PassportModal.jsx';
import { GlobalBackground } from './island/background/GlobalBackground.jsx';
import { YEAR_CHRONICLE, getCuratedArticle } from './island/yearChronicle.js';
import { RADIO_BROADCASTS, detectLocalDayPeriod, getZoneByPath, playIslandChime } from './island/config.js';
import { getOrCreateVisitorTicket, getRelicForArticleSlug, recordArticleRead, useTreasureGame } from './island/treasure.js';
import aboutAvatarUrl from './assets/about-avatar.jpg';

const BASE_PATH = (import.meta.env.BASE_URL || '/princevlog/').replace(/\/$/, '');
const API_BASE = `${BASE_PATH}/api`;
const PROFILE_CHAT_UNKNOWN = '这个问题我从 Prince 的文章里没有找到可靠信息，建议你直接问他本人。';
const suggestedProfileQuestions = [
  'Prince 这几年最大的变化是什么？',
  '他经历过哪些重要转折？',
  '他是一个什么样的人？'
];
const PUBLIC_THEMES = [
  { id: 'sage', label: '晨光海屿', colors: ['#e05a2b', '#0f766e', '#f6f1e7'] },
  { id: 'sky', label: '晴空蓝', colors: ['#1d4ed8', '#0284c7', '#f4f7fc'] },
  { id: 'peach', label: '日落珊瑚', colors: ['#c2410c', '#d97706', '#fbf3e8'] }
];

function readStoredPublicTheme() {
  try {
    const stored = window.localStorage.getItem('princevlog-public-theme');
    return PUBLIC_THEMES.some((item) => item.id === stored) ? stored : PUBLIC_THEMES[0].id;
  } catch {
    return PUBLIC_THEMES[0].id;
  }
}

function routeFromLocation() {
  const pathname = window.location.pathname.startsWith(BASE_PATH)
    ? window.location.pathname.slice(BASE_PATH.length)
    : window.location.pathname;
  return `${pathname || '/'}${window.location.search || ''}`;
}

async function api(endpoint, options = {}) {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(`${API_BASE}${endpoint}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {})
    },
    body: isFormData || !options.body ? options.body : JSON.stringify(options.body)
  });

  const text = await response.text();
  const payload = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(payload.error || '请求失败');
  }
  return payload;
}

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
}

function formatDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const pad = (item) => String(item).padStart(2, '0');
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  ].join(' ');
}

function plainTextFromMarkedTokens(tokens = []) {
  return tokens.map((token) => {
    if (Array.isArray(token.tokens)) return plainTextFromMarkedTokens(token.tokens);
    if (typeof token.text === 'string') return token.text;
    if (typeof token.raw === 'string') return token.raw;
    return '';
  }).join('');
}

function normalizeHeadingText(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function createHeadingId(text, index, usedIds) {
  const base = normalizeHeadingText(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56) || `section-${index + 1}`;
  const count = usedIds.get(base) || 0;
  usedIds.set(base, count + 1);
  return count ? `${base}-${count + 1}` : base;
}

function extractArticleHeadings(content) {
  try {
    const usedIds = new Map();
    return marked.lexer(content || '')
      .filter((token) => token.type === 'heading' && token.depth >= 1 && token.depth <= 4)
      .map((token, index) => {
        const title = normalizeHeadingText(
          plainTextFromMarkedTokens(token.tokens) || token.text || `章节 ${index + 1}`
        );
        return {
          id: createHeadingId(title, index, usedIds),
          title,
          depth: Math.min(Math.max(Number(token.depth) || 1, 1), 4)
        };
      });
  } catch {
    return [];
  }
}

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const Markdown = React.memo(function Markdown({ content, headings = [] }) {
  const ref = useRef(null);
  const html = useMemo(() => {
    const clean = DOMPurify.sanitize(marked.parse(content || ''));
    if (!headings || headings.length === 0) return clean;
    let index = 0;
    return clean.replace(/<h([1-6])(\s[^>]*)?>/gi, (match, level, attrs = '') => {
      const heading = headings[index++];
      if (!heading?.id) return match;
      const safeId = escapeHtmlAttr(heading.id);
      const cleanedAttrs = String(attrs || '').replace(/\s+(?:id|tabindex)=["'][^"']*["']/gi, '');
      const hasClass = /\sclass=["']([^"']*)["']/i.test(cleanedAttrs);
      const nextAttrs = hasClass
        ? cleanedAttrs.replace(/\sclass=["']([^"']*)["']/i, (_, cls) => ` class="${cls} markdown-heading"`)
        : `${cleanedAttrs} class="markdown-heading"`;
      return `<h${level}${nextAttrs} id="${safeId}" tabindex="-1">`;
    });
  }, [content, headings]);
  const markup = useMemo(() => ({ __html: html }), [html]);

  useEffect(() => {
    const headingNodes = ref.current?.querySelectorAll('h1, h2, h3, h4, h5, h6') || [];
    headingNodes.forEach((node, index) => {
      const heading = headings[index];
      if (!heading?.id) return;
      if (node.id !== heading.id) node.id = heading.id;
      node.tabIndex = -1;
      node.classList.add('markdown-heading');
    });
  }, [headings, html]);

  return <div ref={ref} className="markdown" dangerouslySetInnerHTML={markup} />;
});

function IconButton({ icon: Icon, children, className = '', ...props }) {
  return (
    <button className={`icon-button ${className}`} {...props}>
      {Icon ? <Icon size={18} /> : null}
      <span>{children}</span>
    </button>
  );
}

function FadeIn({ children, className = '', delay = 0, tag: Tag = 'div', ...props }) {
  const ref = useCallback((node) => {
    if (!node) return;
    if (delay) node.style.transitionDelay = `${delay}ms`;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          node.classList.add('visible');
          observer.unobserve(node);
        }
      },
      { threshold: 0.06 }
    );
    observer.observe(node);
  }, [delay]);

  return <Tag ref={ref} className={`fade-in ${className}`} {...props}>{children}</Tag>;
}

function Footer({ onSummonMascot }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="brand-mark">ML</span>
          <span>Museum of My Life · 人生群岛</span>
        </div>
        <p>一座持续扩建的私人数字岛屿 · 2018 — {new Date().getFullYear()}</p>
        <nav className="footer-links" aria-label="更多内容">
          <SiteLink to="/bazaar">不正经集市</SiteLink>
          <SiteLink to="/vault">迷雾收藏岛</SiteLink>
          <SiteLink to="/moments">此刻</SiteLink>
          <SiteLink to="/projects">作品</SiteLink>
          <SiteLink to="/trips">旅行</SiteLink>
          <SiteLink to="/admin">后台管理</SiteLink>
          {onSummonMascot ? (
            <button type="button" className="footer-egg-btn" onClick={onSummonMascot}>
              呼叫岛岛
            </button>
          ) : null}
        </nav>
        <small>&copy; {new Date().getFullYear()} PrinceVlog · 按 Shift + R 收听岛内广播</small>
      </div>
    </footer>
  );
}

function usePageData(loader, deps = []) {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  useEffect(() => {
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    loader()
      .then((data) => alive && setState({ loading: false, error: '', data }))
      .catch((error) => alive && setState({ loading: false, error: error.message, data: null }));
    return () => {
      alive = false;
    };
  }, deps);

  return state;
}

function Shell({ route, navigate }) {
  const path = route.split('?')[0];

  if (path.startsWith('/admin')) {
    return <AdminApp navigate={navigate} />;
  }

  return (
    <PublicLayout navigate={navigate} path={path}>
      {(ctx) => (
        <>
          {path === '/' && <HomePage navigate={navigate} ctx={ctx} />}
          {path === '/articles' && <SearchArticles key={route} soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} />}
          {path === '/timeline' && <TimelinePage navigate={navigate} soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} onOpenTimeMachine={ctx.openTimeMachine} />}
          {path.startsWith('/article/') && <ArticleDetailPage key={path} identifier={decodeURIComponent(path.replace('/article/', ''))} soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} />}
          {path === '/gallery' && <GalleryExperience key={route} soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} />}
          {path === '/about' && <AboutPage soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} />}
          {path === '/bazaar' && <BazaarPage navigate={navigate} soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} />}
          {path === '/vault' && <MistVaultPage navigate={navigate} onOpenCodex={ctx.openCodex} />}
          {(['/moments', '/years', '/projects', '/trips'].includes(path) || path.startsWith('/year/') || path.startsWith('/trip/')) && (
            <LibraryPage key={path} path={path} Markdown={Markdown} soundEnabled={ctx.soundEnabled} onNotify={ctx.notify} onOpenTimeMachine={ctx.openTimeMachine} />
          )}
        </>
      )}
    </PublicLayout>
  );
}

function PublicLayout({ children, navigate, path }) {
  const [theme, setTheme] = useState(readStoredPublicTheme);
  const [periodId, setPeriodId] = useState(() => detectLocalDayPeriod());
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [soundscapeOpen, setSoundscapeOpen] = useState(false);
  const [soundscapeActive, setSoundscapeActive] = useState(false);
  const [passportOpen, setPassportOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [transitionZone, setTransitionZone] = useState(null);
  const [toast, setToast] = useState('');
  const [timeMachineOpen, setTimeMachineOpen] = useState(false);
  const [timeMachineYears, setTimeMachineYears] = useState([]);
  const [yearWarp, setYearWarp] = useState(null);
  const [heroInView, setHeroInView] = useState(true);
  const [scrollZoneId, setScrollZoneId] = useState(null);
  const [hasUnseenTicket, setHasUnseenTicket] = useState(false);
  const islandRef = useRef(null);
  const toastTimerRef = useRef(0);
  const logoTapRef = useRef({ count: 0, timer: 0 });
  const treasure = useTreasureGame();

  const notify = useCallback((message, duration = 4800) => {
    setToast(message);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), duration);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  // First-visit souvenir ticket (non-blocking: badge dot + gentle toast)
  useEffect(() => {
    const { ticket, isNew } = getOrCreateVisitorTicket();
    if (!ticket.seen) setHasUnseenTicket(true);
    if (!isNew) return undefined;
    const timer = window.setTimeout(() => {
      notify('岛岛给你留了一张登岛纪念票，点右上角「门票」就能领取保存～', 5200);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [notify]);

  // Reset hero visibility, scroll zone & auto-stamp Passport on route change
  useEffect(() => {
    setHeroInView(path === '/');
    setScrollZoneId(null);
    const zone = getZoneByPath(path);
    if (zone?.id && (zone.id !== 'mist' || treasure.unlocked)) {
      recordZoneStamp(zone.id);
    }
  }, [path, treasure.unlocked]);

  // Global Ctrl+K / Cmd+K Curator's Command Palette
  useEffect(() => {
    const onCmdKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onCmdKey);
    return () => window.removeEventListener('keydown', onCmdKey);
  }, []);

  const openTimeMachine = useCallback(() => {
    setTimeMachineOpen(true);
    if (timeMachineYears.length) return;
    api('/public/library')
      .then((data) => setTimeMachineYears(Array.isArray(data?.years) ? data.years : []))
      .catch(() => {});
  }, [timeMachineYears.length]);

  const travelToYear = useCallback((yearKey) => {
    const key = String(yearKey);
    setTimeMachineOpen(false);
    playIslandChime('warp', soundEnabled);
    const meta = YEAR_CHRONICLE[key];
    const onHome = path === '/';
    if (onHome) {
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
      islandRef.current?.focusTimeLighthouse();
    }
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    window.setTimeout(() => {
      setYearWarp({
        year: key,
        code: meta?.code,
        era: meta?.era,
        subtitle: meta?.subtitle,
        city: meta?.city,
        accent: meta?.palette?.accent,
        bg: meta?.palette?.bg,
      });
      window.setTimeout(() => {
        navigate(`/year/${key}`);
        window.setTimeout(() => setYearWarp(null), reduced ? 120 : 420);
      }, reduced ? 200 : 980);
    }, onHome && !reduced ? 620 : 40);
  }, [navigate, path, soundEnabled]);

  const locateZone = useCallback((zoneId) => {
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => islandRef.current?.previewZone(zoneId), 260);
  }, []);

  const openFullMap = useCallback(() => {
    if (path === '/') {
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => islandRef.current?.resetView(), 200);
    } else {
      navigate('/');
    }
  }, [navigate, path]);

  const miniMapSelect = useCallback((zone) => {
    if (path === '/') {
      locateZone(zone.id);
      return;
    }
    if (zone.id === 'mist' && !treasure.unlocked) {
      setCodexOpen(true);
      return;
    }
    navigate(zone.route);
  }, [locateZone, navigate, path, treasure.unlocked]);

  const navigateToClue = useCallback((exhibit) => {
    if (!exhibit) return;
    if (exhibit.onIsland && path === '/') {
      locateZone(exhibit.zoneId === 'bazaar' ? 'bazaar' : exhibit.zoneId);
      return;
    }
    navigate(exhibit.route);
  }, [locateZone, navigate, path]);

  useEffect(() => {
    try {
      window.localStorage.setItem('princevlog-public-theme', theme);
    } catch {
      // Storage can be unavailable in private or embedded browsing contexts.
    }
  }, [theme]);

  // Global Shift+R Easter egg radio broadcast
  useEffect(() => {
    const onKeyDown = (event) => {
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
      if (event.shiftKey && !event.ctrlKey && !event.metaKey && event.key.toLowerCase() === 'r') {
        event.preventDefault();
        treasure.recordEgg('radio-shift-r');
        const msg = RADIO_BROADCASTS[Math.floor(Math.random() * RADIO_BROADCASTS.length)];
        notify(msg, 6400);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notify, treasure]);

  // Gentle bottom-left minimap replaces the old corner peek on subpages

  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, (doc?.scrollHeight || 0) - (window.innerHeight || 0));
      setScrolled(y > 20);
      setShowTop(y > 380);
      setScrollProgress(Math.min(1, Math.max(0, y / maxScroll)));
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [path]);

  const enterZone = useCallback((zone) => {
    if (!zone) return;
    setTransitionZone(zone);
    window.setTimeout(() => {
      navigate(zone.route);
      window.setTimeout(() => setTransitionZone(null), 260);
    }, 460);
  }, [navigate]);

  function handleBrandClick() {
    navigate('/');
    const ref = logoTapRef.current;
    ref.count += 1;
    window.clearTimeout(ref.timer);
    if (ref.count >= 5) {
      ref.count = 0;
      treasure.recordEgg('logo-5x');
      notify('恭喜触发 5 连击彩蛋！岛岛正在码头为你放烟花！', 5500);
      return;
    }
    ref.timer = window.setTimeout(() => {
      ref.count = 0;
    }, 1400);
  }

  const ringCircumference = 2 * Math.PI * 19;
  const ringOffset = ringCircumference * (1 - scrollProgress);
  const isArticle = path.startsWith('/article/');
  const isHome = path === '/';
  const ctx = {
    openCodex: () => setCodexOpen(true),
    openTicket: () => setTicketOpen(true),
    openTimeMachine,
    enterZone,
    soundEnabled,
    toggleSound: () => setSoundEnabled((v) => !v),
    notify,
    islandRef,
    locateZone,
    hasUnseenTicket,
    onHeroVisibilityChange: setHeroInView,
    onActiveZoneChange: setScrollZoneId,
    scrollZoneId,
    periodId,
    setPeriodId,
  };
  const pathZone = getZoneByPath(path);
  const showMiniMap = !isHome || !heroInView;

  return (
    <div className={`public-shell museum-shell ${isHome ? 'is-home' : 'is-subpage'}`} data-theme={theme} data-period={periodId}>
      <GlobalBackground
        path={path}
        periodId={periodId}
        scrollProgress={scrollProgress}
        soundEnabled={soundEnabled}
        onNotify={notify}
        onRecordEgg={treasure.recordEgg}
      />
      {!isArticle ? (
        <div className="site-scroll-bar" aria-hidden="true">
          <i style={{ transform: `scaleX(${scrollProgress})` }} />
        </div>
      ) : null}
      <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${isHome ? 'is-home-header' : ''}`}>
        <div className="header-bar">
          <button className="brand" onClick={handleBrandClick} title="返回人生群岛">
            <span className="brand-mark">ML</span>
            <span className="brand-name">人生群岛</span>
            <span className="brand-sub">Museum</span>
          </button>
          <div className="header-actions">
            <nav aria-label="前台导航">
              <button className={path === '/' ? 'active' : ''} aria-label="首页" onClick={() => navigate('/')}>
                <Home size={15} /><span>首页</span>
              </button>
              <button className={path === '/articles' || path.startsWith('/article/') ? 'active' : ''} aria-label="文章" onClick={() => navigate('/articles')}>
                <FileText size={15} /><span>文章</span>
              </button>
              <button className={path === '/timeline' || path === '/years' || path.startsWith('/year/') ? 'active' : ''} aria-label="年度档案" onClick={() => navigate('/years')}>
                <Clock3 size={15} /><span>年度</span>
              </button>
              <button className={path === '/gallery' ? 'active' : ''} aria-label="相册" onClick={() => navigate('/gallery')}>
                <Camera size={15} /><span>相册</span>
              </button>
              <button className={path === '/bazaar' ? 'active' : ''} aria-label="不正经集市" onClick={() => navigate('/bazaar')}>
                <Sparkles size={15} /><span>集市</span>
              </button>
              <button className={path === '/about' ? 'active' : ''} aria-label="关于我" onClick={() => navigate('/about')}>
                <UserRound size={15} /><span>关于我</span>
              </button>
            </nav>
            <button type="button" className="header-cmd-btn" onClick={() => setCmdOpen(true)} aria-label="打开全岛指令台" title="全岛快速指令台 (Ctrl/⌘ + K)">
              <Search size={14} />
              <kbd>⌘K</kbd>
            </button>
            <button
              type="button"
              className={`header-soundscape-btn ${soundscapeActive ? 'is-playing' : ''}`}
              onClick={() => setSoundscapeOpen(true)}
              aria-label="群岛环境声景"
              title="群岛自然白噪音混音台"
            >
              <Headphones size={15} />
            </button>
            <button type="button" className="header-passport-btn" onClick={() => setPassportOpen(true)} aria-label="登岛集章护照" title="我的登岛集章护照">
              <Stamp size={15} />
            </button>
            <button type="button" className="header-codex-btn" onClick={() => setCodexOpen(true)} aria-label="打开探索图鉴">
              <Compass size={15} />
              <span>{treasure.count}/{treasure.total}</span>
            </button>
            <button type="button" className="header-ticket-btn has-dot-wrap" onClick={() => setTicketOpen(true)} aria-label="今日门票">
              <Ticket size={15} />
              {hasUnseenTicket ? <i className="unseen-dot" aria-hidden="true" /> : null}
            </button>
            <StyleSwitcher theme={theme} onChange={setTheme} />
          </div>
        </div>
      </header>
      <main key={path} className="route-stage">
        {typeof children === 'function' ? children(ctx) : children}
      </main>
      <Footer onSummonMascot={() => {
        const lines = ['岛岛从左下角的小地图里探出了头：“还在认真逛展呀！”', '岛岛：“到！馆长随叫随到，点左下角地图就能回岛。”', '岛岛打了个哈欠：“听到了听到了，继续带路！”'];
        notify(lines[Math.floor(Math.random() * lines.length)], 4200);
      }} />

      {toast ? (
        <div className="island-toast" role="status" aria-live="polite">
          <Sparkles size={15} />
          <span>{toast}</span>
          <button type="button" aria-label="关闭提示" onClick={() => setToast('')}><X size={13} /></button>
        </div>
      ) : null}

      <MiniIslandMap
        visible={showMiniMap}
        isHome={isHome}
        activeZoneId={isHome ? scrollZoneId : pathZone?.id || null}
        unlocked={treasure.unlocked}
        onOpenFullMap={openFullMap}
        onSelectZone={miniMapSelect}
      />

      <button
        type="button"
        className={`back-to-top ${showTop ? 'is-visible' : ''}`}
        aria-label="回到顶部"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle className="ring-track" cx="22" cy="22" r="19" />
          <circle
            className="ring-fill"
            cx="22"
            cy="22"
            r="19"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
          />
        </svg>
        <ArrowUp size={17} />
      </button>

      <ZoneTransition zone={transitionZone} yearWarp={yearWarp} />
      <TimeMachineModal
        open={timeMachineOpen}
        onClose={() => setTimeMachineOpen(false)}
        years={timeMachineYears}
        onTravelYear={travelToYear}
      />
      <TreasureCodexModal
        open={codexOpen}
        onClose={() => setCodexOpen(false)}
        found={treasure.found}
        unlocked={treasure.unlocked}
        onVisitVault={() => navigate('/vault')}
        onNavigateToClue={navigateToClue}
        onReset={() => {
          treasure.reset();
          notify('探索进度已重置，祝你重新寻宝愉快！');
        }}
      />
      <VisitorTicketModal
        open={ticketOpen}
        onClose={() => setTicketOpen(false)}
        foundCount={treasure.count}
        unlocked={treasure.unlocked}
        onTicketSeen={() => setHasUnseenTicket(false)}
        onNotify={notify}
      />
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        navigate={navigate}
        onTravelYear={travelToYear}
        onSetPeriod={(p) => { setPeriodId(p); notify(`全岛天色已切换为「${p === 'morning' ? '早晨' : p === 'afternoon' ? '下午' : p === 'dusk' ? '黄昏' : '夜晚'}」`); }}
        onSetTheme={(t) => { setTheme(t); notify('全站纸张配色已切换'); }}
        onOpenCodex={() => setCodexOpen(true)}
        onOpenTicket={() => setTicketOpen(true)}
        onOpenPassport={() => setPassportOpen(true)}
        onOpenSoundscape={() => setSoundscapeOpen(true)}
        unlocked={treasure.unlocked}
      />
      <SoundscapeModal
        open={soundscapeOpen}
        onClose={() => setSoundscapeOpen(false)}
        onActiveChange={setSoundscapeActive}
      />
      <PassportModal
        open={passportOpen}
        onClose={() => setPassportOpen(false)}
        navigate={navigate}
        relicCount={treasure.count}
        relicTotal={treasure.total}
        eggCount={treasure.eggs.length}
        unlocked={treasure.unlocked}
        onOpenCodex={() => setCodexOpen(true)}
      />
    </div>
  );
}

function StyleSwitcher({ theme, onChange }) {
  const [open, setOpen] = useState(false);
  const switcherRef = useRef(null);
  const activeTheme = PUBLIC_THEMES.find((item) => item.id === theme) || PUBLIC_THEMES[0];

  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => {
      if (!switcherRef.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        switcherRef.current?.querySelector('button')?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  function chooseTheme(id) {
    onChange(id);
    setOpen(false);
  }

  return (
    <div className="style-switcher" ref={switcherRef}>
      <button
        type="button"
        className="style-trigger"
        aria-label="选择浅色主题"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Palette size={17} />
        <span>风格</span>
        <i className="style-current" style={{ background: activeTheme.colors[0] }} />
      </button>
      {open ? (
        <div className="style-menu" role="group" aria-label="浅色主题">
          {PUBLIC_THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={theme === item.id ? 'active' : ''}
              aria-pressed={theme === item.id}
              onClick={() => chooseTheme(item.id)}
            >
              <span className="theme-swatch" aria-hidden="true">
                {item.colors.map((color) => <i key={color} style={{ background: color }} />)}
              </span>
              <span>{item.label}</span>
              {theme === item.id ? <Check size={15} /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function AboutPage({ soundEnabled = false, onNotify }) {
  return (
    <div className="about-page-shell">
      <div className="feature-width exhibit-top-bar">
        <SiteLink className="back-pill-link" to="/">← 返回人生群岛</SiteLink>
        <div className="exhibit-top-right">
          <HiddenRelicButton exhibitId="golden-ticket" soundEnabled={soundEnabled} onNotify={onNotify} />
          <span className="exhibit-zone-tag" style={{ '--tag-color': '#e05a2b' }}>EX-00 · CENTRAL DOCK</span>
        </div>
      </div>
      <AboutMeSection />
      <section className="feature-width about-dossier" aria-label="馆主档案卡片">
        <div className="about-dossier-grid">
          <article className="about-dossier-card">
            <small>01 · FOOTPRINT</small>
            <h3>城市迁徙航线</h3>
            <p>威海起步，三赴深圳打拼，奔波湖南完成考试，如今驾车迁往济南开启下一段日常。</p>
          </article>
          <article className="about-dossier-card">
            <small>02 · LONG-TERMISM</small>
            <h3>八年十万字复盘</h3>
            <p>从 2018 到 2026，每年年底都会坐下来写一封长信，不美化弯路，也不辜负微小的进步。</p>
          </article>
          <article className="about-dossier-card">
            <small>03 · BREAKTHROUGH</small>
            <h3>慢但笃定的闯关</h3>
            <p>靠一台二手 ThinkPad 推开技术大门，在兜里剩 900 块时转行写代码，历时五年拿齐工学学士学位。</p>
          </article>
          <article className="about-dossier-card">
            <small>04 · OFFLINE LIFE</small>
            <h3>代码之外的风</h3>
            <p>喜欢徒步与爬山——走过雨夜黄山、22 小时登顶峨眉；也爱吹吹十孔口琴，记录糖糖和果果。</p>
          </article>
        </div>
        <div className="about-quick-routes">
          <SiteLink to="/articles" className="solid-link">走进思想森林 <ArrowUpRight size={15} /></SiteLink>
          <SiteLink to="/timeline" className="hero-ghost-link">查看 2018–2026 时间轴</SiteLink>
          <SiteLink to="/bazaar" className="hero-ghost-link">去不正经集市逛逛</SiteLink>
        </div>
      </section>
      <ProjectsPreview />
    </div>
  );
}

function AboutMeSection() {
  const avatarTilt = useMemo(() => createTiltHandlers(8), []);
  return (
    <section className="about-me-section" id="about-me">
      <div className="about-avatar-card tilt-card" {...avatarTilt}>
        <span className="tilt-glare" aria-hidden="true" />
        <div className="about-avatar-frame">
          <img src={aboutAvatarUrl} alt="PrinceVlog 个人头像" />
        </div>
        <span><Sun size={14} className="solar-spin" aria-hidden="true" />馆主 Prince · 威海 → 深圳 → 济南</span>
      </div>
      <div className="about-copy">
        <span className="about-kicker"><Sparkles size={16} />CURATOR PROFILE · 阳光小简历</span>
        <h2>你好，我是 Prince</h2>
        <p>
          一个写代码、也认真给生活做档案的普通人。从 2018 年借钱买下第一台二手 ThinkPad 开始，我在流水线、客服、创业、退租转行、三次深漂和五年自考之间一路闯关——踩过不少坑，但也靠着笨办法和一点点不服输，把很多当年觉得够不着的目标一点点变成了现实。
        </p>
        <p>
          这座「人生群岛」不是一份光鲜的履历表，而是我持续扩建的私人数字博物馆：里面收着 2018 到 2026 的十万余字年终总结、沿途照片、爬过的山，以及那些当时觉得天塌了、回头看却忍不住发笑的弯路。
        </p>
        <p className="about-motto-quote">
          人生就像旅行者 1 号，一场不能回头的深空探测之旅；走得慢一点没关系，只要还在诚实记录、继续出发，普通人也能把路越走越宽。
        </p>
        <div className="about-tags" aria-label="我的关键词">
          <span style={{ '--tag-index': 0 }}>写代码也写生活</span>
          <span style={{ '--tag-index': 1 }}>八年年终总结作者</span>
          <span style={{ '--tag-index': 2 }}>长期主义与复盘控</span>
          <span style={{ '--tag-index': 3 }}>徒步爬山爱好者</span>
          <span style={{ '--tag-index': 4 }}>人生群岛馆主</span>
        </div>
        <div className="about-social-links" aria-label="社交帐号">
          <a href="https://github.com/sssjack" target="_blank" rel="noreferrer">
            <Github size={18} /><span>GitHub</span><ArrowUpRight size={15} aria-hidden="true" />
          </a>
          <a href="https://www.zhihu.com/people/68505a0583a497cb4f7dc67fe37869d7" target="_blank" rel="noreferrer">
            <MessageCircle size={18} /><span>知乎</span><ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

function HomePage({ navigate, ctx }) {
  const hero = (
    <IslandViewport
      ref={ctx?.islandRef}
      onEnterZone={(zone) => ctx?.enterZone ? ctx.enterZone(zone) : navigate(zone.route)}
      onOpenCodex={() => ctx?.openCodex?.()}
      onOpenTicket={() => ctx?.openTicket?.()}
      onOpenTimeMachine={ctx?.openTimeMachine}
      soundEnabled={Boolean(ctx?.soundEnabled)}
      onToggleSound={() => ctx?.toggleSound?.()}
      onLogoEgg={() => ctx?.notify?.('触发馆长 5 连击彩蛋！全岛星雨降落中！')}
      onBroadcast={() => ctx?.notify?.(RADIO_BROADCASTS[Math.floor(Math.random() * RADIO_BROADCASTS.length)], 6400)}
      onHeroVisibilityChange={ctx?.onHeroVisibilityChange}
      highlightedZoneId={ctx?.scrollZoneId || null}
      hasUnseenTicket={Boolean(ctx?.hasUnseenTicket)}
      periodId={ctx?.periodId}
      onPeriodChange={ctx?.setPeriodId}
    />
  );
  return <HomeExperience
    heroSlot={hero}
    onOpenCodex={() => ctx?.openCodex?.()}
    onLocateZone={ctx?.locateZone}
    onActiveZoneChange={ctx?.onActiveZoneChange}
    onOpenTimeMachine={ctx?.openTimeMachine}
  >
    <details className="home-extra">
      <summary>
        <span className="drawer-summary-left">
          <i className="drawer-icon" aria-hidden="true"><Sparkles size={18} /></i>
          <span>问问文章里的我</span>
          <em className="drawer-badge">AI · 实时检索</em>
        </span>
      </summary>
      <div className="home-extra-body"><ProfileAiChat navigate={navigate} /></div>
    </details>
    <details className="home-extra">
      <summary>
        <span className="drawer-summary-left">
          <i className="drawer-icon" aria-hidden="true"><MessageSquare size={18} /></i>
          <span>留一句话给我</span>
          <em className="drawer-badge">Guestbook</em>
        </span>
      </summary>
      <div className="home-extra-body"><HomeMessages /></div>
    </details>
  </HomeExperience>;
}

function HomeMessages() {
  const { data, loading, error } = usePageData(() => api('/public/messages'), []);
  if (loading) return <Loading label="正在读取留言" />;
  if (error) return <ErrorView message={error} />;
  return <MessageBoard initialMessages={data?.messages || []} />;
}

function ProfileAiChat({ navigate }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const streamTimers = useRef([]);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: '嗨，我会翻 Prince 已发布的文章来回答。文章里没写清楚的事，我会老实说不知道，再建议你问他本人。'
    }
  ]);

  useEffect(() => () => {
    streamTimers.current.forEach((timer) => window.clearTimeout(timer));
    streamTimers.current = [];
  }, []);

  function queueProfileStreamTick(callback, delay) {
    const timer = window.setTimeout(() => {
      streamTimers.current = streamTimers.current.filter((item) => item !== timer);
      callback();
    }, delay);
    streamTimers.current.push(timer);
  }

  function streamProfileAnswer(messageId, nextContent, sources = [], onDone = () => {}) {
    const fullAnswer = nextContent || PROFILE_CHAT_UNKNOWN;
    let cursor = 0;
    const chunkSize = fullAnswer.length > 120 ? 3 : 2;

    const reveal = () => {
      cursor = Math.min(fullAnswer.length, cursor + chunkSize);
      const done = cursor >= fullAnswer.length;
      const visibleContent = fullAnswer.slice(0, cursor);

      setMessages((current) => current.map((item) => (
        item.id === messageId
          ? {
            ...item,
            content: visibleContent,
            sources: done ? sources : [],
            loading: false,
            streaming: !done
          }
          : item
      )));

      if (done) {
        onDone();
        return;
      }

      const previousChar = fullAnswer[cursor - 1] || '';
      queueProfileStreamTick(reveal, /[。！？!?]/u.test(previousChar) ? 80 : 20);
    };

    reveal();
  }

  async function askProfile(nextQuestion = question) {
    const cleanQuestion = nextQuestion.trim();
    if (!cleanQuestion || loading) return;
    const userMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: cleanQuestion
    };
    const pendingId = `assistant-${Date.now()}`;
    setQuestion('');
    setLoading(true);
    setMessages((current) => [
      ...current,
      userMessage,
      { id: pendingId, role: 'assistant', content: '', loading: true }
    ]);

    try {
      const result = await api('/public/profile-chat', {
        method: 'POST',
        body: { question: cleanQuestion }
      });
      streamProfileAnswer(pendingId, result.answer || PROFILE_CHAT_UNKNOWN, result.sources || [], () => {
        setLoading(false);
      });
    } catch (error) {
      streamProfileAnswer(pendingId, error.message || 'AI 刚刚短暂掉线了，等一下再问我。', [], () => {
        setLoading(false);
      });
    }
  }

  function submit(event) {
    event.preventDefault();
    askProfile();
  }

  return (
    <FadeIn tag="section" className="content-band profile-chat-section" id="profile-chat">
      <div className="profile-chat-copy">
        <span className="about-kicker"><MessageCircle size={16} />Ask Prince AI</span>
        <h2>问问文章里的我</h2>
        <p>
          好奇我的故事？从一个小问题开始。
          让 AI 带你翻翻我的文章，聊聊那些走过的路。
        </p>
      </div>
      <div className="profile-chat-panel">
        <div className="profile-chat-messages" aria-live="polite">
          {messages.map((message) => (
            <article className={`profile-chat-message ${message.role}`} key={message.id}>
              <span>{message.role === 'user' ? '你' : 'PV'}</span>
              {message.loading ? (
                <div className="profile-chat-thinking" role="status" aria-label="AI 正在思考">
                  <span>正在翻文章</span>
                  <i />
                  <i />
                  <i />
                </div>
              ) : (
                <p>
                  {message.content}
                  {message.streaming ? <i className="profile-chat-caret" aria-hidden="true" /> : null}
                </p>
              )}
              {message.sources?.length ? (
                <div className="profile-chat-sources">
                  <small>参考文章</small>
                  {message.sources.map((source) => (
                    <button
                      type="button"
                      key={source.id || source.slug || source.title}
                      onClick={() => source.slug && navigate(`/article/${source.slug}`)}
                    >
                      {source.title}
                    </button>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
        <div className="profile-chat-suggestions" aria-label="推荐问题">
          {suggestedProfileQuestions.map((item) => (
            <button type="button" key={item} disabled={loading} onClick={() => askProfile(item)}>
              {item}
            </button>
          ))}
        </div>
        <form className="profile-chat-form" onSubmit={submit}>
          <input
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="问一个关于 Prince 的问题"
            aria-label="向 Prince AI 提问"
            maxLength={500}
          />
          <button type="submit" aria-label="发送问题" disabled={loading || !question.trim()}>
            <Send size={18} />
          </button>
        </form>
      </div>
    </FadeIn>
  );
}

function TimelinePage({ navigate, soundEnabled = false, onNotify, onOpenTimeMachine }) {
  return (
    <section className="page-shell timeline-page">
      <div className="exhibit-top-bar">
        <SiteLink className="back-pill-link" to="/">← 返回人生群岛</SiteLink>
        <div className="exhibit-top-right">
          {onOpenTimeMachine ? (
            <button type="button" className="tm-inline-btn" onClick={onOpenTimeMachine}>
              <Clock3 size={14} /> 时间机器
            </button>
          ) : null}
          <HiddenRelicButton exhibitId="mist-key" soundEnabled={soundEnabled} onNotify={onNotify} />
          <span className="exhibit-zone-tag" style={{ '--tag-color': '#dc4a2d' }}>EX-01 · TIME LIGHTHOUSE</span>
        </div>
      </div>
      <YearTimelineExperience navigate={navigate} />
    </section>
  );
}

function YearTimelineExperience({ navigate, compact = false }) {
  const [selectedId, setSelectedId] = useState('');
  const { loading, error, data } = usePageData(() => api('/public/timeline'), []);
  const timeline = data?.timeline || { years: [], totalEvents: 0 };
  const insight = data?.insight || {};
  const visibleYears = useMemo(() => (
    compact
      ? timeline.years.slice(0, 3).map((group) => ({ ...group, events: group.events.slice(0, 6) }))
      : timeline.years
  ), [timeline.years, compact]);
  const flatEvents = useMemo(() => visibleYears.flatMap((group) => group.events), [visibleYears]);
  const activeEvent = flatEvents.find((event) => event.id === selectedId) || flatEvents[0] || null;

  useEffect(() => {
    if (!flatEvents.length) return;
    if (!selectedId || !flatEvents.some((event) => event.id === selectedId)) {
      setSelectedId(flatEvents[0].id);
    }
  }, [flatEvents, selectedId]);

  if (loading) return <Loading label="正在读取年终时间轴" />;
  if (error) return <ErrorView message={error} />;

  return (
    <div className={`timeline-experience ${compact ? 'compact' : 'full'}`}>
      <div className="section-head timeline-head">
        <span><Sparkles size={16} />Chronicle</span>
        <h2>时间轴</h2>
        <p>沿着时间往回走，看看每一年的自己。</p>
      </div>

      {flatEvents.length === 0 ? (
        <EmptyState text="年终总结文章里暂时没有可识别的时间节点。" />
      ) : (
        <div className="timeline-stage">
          <aside className="timeline-event-detail-shell" aria-live="polite">
            <div className="timeline-event-detail">
              {activeEvent ? (
                <div className="timeline-detail-body" key={activeEvent.id}>
                  <div className="timeline-detail-kicker">
                    <Calendar size={16} />
                    <span>{activeEvent.dateLabel} / {activeEvent.year}</span>
                    {activeEvent.featured ? (
                      <span className="timeline-detail-badge"><Star size={13} />重点节点</span>
                    ) : null}
                  </div>
                  <h3>{activeEvent.title}</h3>
                  <p>{activeEvent.detail}</p>
                  <div className="timeline-detail-actions">
                    <button type="button" onClick={() => navigate(`/article/${activeEvent.articleSlug}`)}>
                      <FileText size={17} />
                      <span>阅读全文</span>
                    </button>
                    {compact ? (
                      <button type="button" onClick={() => navigate('/timeline')}>
                        <Clock3 size={17} />
                        <span>完整时间轴</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </aside>

          <div className="timeline-constellation" aria-label="年终总结时间轴">
            {visibleYears.map((group, groupIndex) => (
              <section className="timeline-year-slice" key={group.year} style={{ '--year-index': groupIndex }}>
                <div className="timeline-year-mark">
                  <strong>{group.year}</strong>
                  <span>{group.events.length} 个节点</span>
                </div>
                <div className="timeline-events">
                  {group.events.map((event, eventIndex) => (
                    <button
                      type="button"
                      className={`timeline-event ${activeEvent?.id === event.id ? 'active' : ''} ${event.featured ? 'featured' : ''}`}
                      key={event.id}
                      aria-pressed={activeEvent?.id === event.id}
                      style={{ '--event-index': eventIndex }}
                      onClick={() => setSelectedId(event.id)}
                    >
                      <span className="timeline-event-meta">
                        <span className="timeline-event-date">{event.dateLabel}</span>
                        {event.featured ? <span className="timeline-event-badge"><Star size={12} />重点</span> : null}
                      </span>
                      <strong>{event.title}</strong>
                      <small>{event.precision === 'day' ? 'DAY' : event.precision === 'year' ? 'YEAR' : 'PHASE'} · {event.articleTitle}</small>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      <AiAnnualInsight insight={insight} />
    </div>
  );
}

function AiAnnualInsight({ insight }) {
  const ready = insight?.status === 'ready' && insight.overall;
  const blocks = [
    { key: 'strengths', title: '反复出现的优势', items: insight?.strengths || [] },
    { key: 'weaknesses', title: '值得留意的模式', items: insight?.weaknesses || [] },
    { key: 'suggestions', title: '建议', items: insight?.suggestions || [] }
  ];

  return (
    <section className={`timeline-insight-panel ${ready ? 'ready' : 'pending'}`}>
      <div className="timeline-insight-orbit" aria-hidden="true" />
      <div className="timeline-insight-head">
        <span><Sparkles size={16} />AI Review</span>
        <h3>这些年终总结里的你</h3>
        <small>{ready ? `${insight.model || 'AI'} · ${formatDate(insight.updatedAt)}` : 'AI 正在读取这些年终总结'}</small>
      </div>
      {ready ? (
        <>
          <p className="insight-disclaimer">基于已公开年终总结的文字观察，供回看时参考。</p><details className="insight-details"><summary>{insight.overall.slice(0, 110)}… 展开复盘与建议</summary><div className="timeline-insight-copy">
            <article>
              <span>对年终总结的评价</span>
              <p>{insight.overall}</p>
            </article>
            <article>
              <span>从文字中看到的变化</span>
              <p>{insight.personalEvaluation}</p>
            </article>
          </div>
          <div className="timeline-insight-grid">
            {blocks.map((block) => (
              <article key={block.key}>
                <h4>{block.title}</h4>
                <ul>
                  {block.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </article>
            ))}
          </div></details>
          <p>依据：上方各年份的原始文章与时间节点，可点击“阅读全文”查看。</p>
        </>
      ) : (
        <div className="timeline-insight-pending">
          <div className="loader" />
          <p>{insight?.status === 'failed' ? 'AI 总评暂时生成失败，稍后会自动重试。' : '总评生成后会在这里展示：评价、个人画像、优点、缺点和建议。'}</p>
        </div>
      )}
    </section>
  );
}

function ArticleCard({ article, navigate, featured = false }) {
  return (
    <article className={`article-card ${featured ? 'featured' : ''}`}>
      <button onClick={() => navigate(`/article/${article.slug}`)}>
        <Cover article={article} />
        <div>
          <span className="pill">{article.categoryName}</span>
          <h3>{article.title}</h3>
          <p>{article.subtitle || article.excerpt || '打开文章，继续阅读。'}</p>
          <footer>
            <span><Eye size={15} />{article.viewCount || 0}</span>
            {article.recommended ? <span><Star size={15} />推荐</span> : null}
          </footer>
        </div>
      </button>
    </article>
  );
}

function ArticleListPage({ navigate }) {
  const params = new URLSearchParams(window.location.search);
  const category = params.get('category') || '';
  const { loading, error, data } = usePageData(() => api(`/public/articles${category ? `?category=${encodeURIComponent(category)}` : ''}`), [category]);
  const articles = data?.articles || [];

  if (loading) return <Loading label="正在加载文章" />;
  if (error) return <ErrorView message={error} />;

  return (
    <section className="page-shell">
      <div className="page-title">
        <span>Articles</span>
        <h1>{category ? '分类文章' : '全部文章'}</h1>
      </div>
      <div className="article-grid">
        {articles.map((article) => <ArticleCard key={article.id} article={article} navigate={navigate} />)}
      </div>
      {articles.length === 0 ? <EmptyState text="这个分类暂时还没有文章。" /> : null}
    </section>
  );
}

function ArticleDetailPage({ identifier, soundEnabled = false, onNotify }) {
  const [comment, setComment] = useState({ author: '', content: '' });
  const [refreshKey, setRefreshKey] = useState(0);
  const { loading, error, data } = usePageData(() => api(`/public/articles/${encodeURIComponent(identifier)}`), [identifier, refreshKey]);
  const article = data?.article;
  const headings = useMemo(() => extractArticleHeadings(article?.content || ''), [article?.content]);
  const curated = useMemo(() => getCuratedArticle(article), [article]);
  const articleRelic = getRelicForArticleSlug(article?.slug);

  useEffect(() => {
    if (article?.slug) {
      recordArticleRead({
        slug: article.slug,
        title: article.title,
        year: article.year || curated?.yearKey || '',
        categoryName: article.categoryName,
      });
    }
  }, [article?.slug]);

  async function submitComment(event) {
    event.preventDefault();
    await api(`/public/articles/${encodeURIComponent(identifier)}/comments`, {
      method: 'POST',
      body: comment
    });
    setComment({ author: '', content: '' });
    setRefreshKey((value) => value + 1);
  }

  if (loading) return <Loading label="正在打开文章" />;
  if (error) return <ErrorView message={error} />;
  if (!article) return <ErrorView message="文章不存在" />;

  const comments = data.comments || [];

  return (
    <article className="article-detail">
      <div className="article-top-crumb exhibit-top-bar">
        <SiteLink className="article-back-link" to="/articles">← 返回思想森林</SiteLink>
        <span className="exhibit-zone-tag" style={{ '--tag-color': curated.palette?.accent || '#15803d' }}>
          {curated.code} · {article.categoryName}
        </span>
      </div>
      <header className="article-hero-card">
        <Cover article={article} detail />
        <div className="article-hero-meta" style={curated.palette ? { '--meta-accent': curated.palette.accent } : undefined}>
          <span className="pill">{article.categoryName}</span>
          <h1>{article.title}</h1>
          {curated.subtitle ? <p className="article-hero-subtitle">{curated.subtitle}</p> : null}
          {curated.isAnnual && curated.tags.length > 0 ? (
            <div className="article-hero-tags" aria-label="标志性事件">
              {curated.tags.map((tag) => <em key={tag}>{tag}</em>)}
            </div>
          ) : null}
          <small>{formatDate(article.updatedAt)} · {article.viewCount || 0} 次阅读</small>
        </div>
      </header>
      <ReadingTools article={article} />
      <div className={`article-reading-layout ${headings.length > 0 ? 'has-toc' : 'no-toc'}`}>
        <ArticleTableOfContents headings={headings} />
        <div className="article-reading-main">
          <Markdown content={article.content} headings={headings} />
          {articleRelic ? (
            <div className="article-relic-strip">
              <span>读到这里，你在纸页间发现了一件闪光的小东西……</span>
              <HiddenRelicButton exhibitId={articleRelic} soundEnabled={soundEnabled} onNotify={onNotify} />
            </div>
          ) : null}
          <AiReviewBlock review={article.aiReview} />
          <RelatedReading data={data} />
          <section className="comment-section">
            <h2>评论</h2>
            <form className="comment-form" onSubmit={submitComment}>
              <input value={comment.author} onChange={(event) => setComment({ ...comment, author: event.target.value })} placeholder="你的名字" />
              <textarea value={comment.content} onChange={(event) => setComment({ ...comment, content: event.target.value })} placeholder="写下你的评论" required />
              <IconButton icon={Send}>发布评论</IconButton>
            </form>
            <div className="comment-list">
              {comments.map((item) => (
                <div className="comment-item" key={item.id}>
                  <strong>{item.author}</strong>
                  <p>{item.content}</p>
                  {item.reply ? <blockquote>{item.reply}</blockquote> : null}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </article>
  );
}

function ArticleTableOfContents({ headings }) {
  const [activeId, setActiveId] = useState(headings[0]?.id || '');
  const [expandAll, setExpandAll] = useState(false);
  const [overrides, setOverrides] = useState({});

  const groups = useMemo(() => {
    if (headings.length === 0) return [];
    const minDepth = Math.min(...headings.map((item) => item.depth));
    const list = [];
    for (const item of headings) {
      if (item.depth <= minDepth || list.length === 0) {
        list.push({ heading: item, children: [] });
      } else {
        list[list.length - 1].children.push(item);
      }
    }
    return list;
  }, [headings]);

  const hasSubheadings = useMemo(
    () => groups.some((group) => group.children.length > 0),
    [groups]
  );

  const activeGroupId = useMemo(() => {
    const found = groups.find(
      (group) => group.heading.id === activeId || group.children.some((child) => child.id === activeId)
    );
    return found?.heading.id || groups[0]?.heading.id || '';
  }, [groups, activeId]);

  const activeTitle = useMemo(
    () => headings.find((item) => item.id === activeId)?.title || groups[0]?.heading.title || '',
    [headings, activeId, groups]
  );

  useEffect(() => {
    const media = window.matchMedia('(min-width: 981px)');
    const update = () => { const node = document.querySelector('.toc-disclosure'); if (node) node.open = media.matches; };
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [headings]);

  useEffect(() => {
    setActiveId(headings[0]?.id || '');
    setExpandAll(false);
    setOverrides({});
  }, [headings]);

  useEffect(() => {
    if (headings.length === 0) return undefined;
    let frame = 0;
    const narrowScreen = window.matchMedia('(max-width: 980px)');

    const syncStickyTop = () => {
      const header = document.querySelector('.site-header');
      const toc = document.querySelector('.article-toc-shell');
      if (!toc) return;
      if (narrowScreen.matches) {
        toc.style.setProperty('--article-toc-sticky-top', `${Math.round((header?.offsetHeight || 88) + 6)}px`);
      } else {
        toc.style.removeProperty('--article-toc-sticky-top');
      }
    };

    const stickyOffset = () => {
      const header = document.querySelector('.site-header');
      const toc = document.querySelector('.article-toc-shell');
      const tocHeight = narrowScreen.matches ? (toc?.offsetHeight || 0) : 0;
      return (header?.offsetHeight || 0) + tocHeight;
    };

    const updateActiveHeading = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const threshold = stickyOffset() + 38;
        let current = headings[0]?.id || '';

        for (const heading of headings) {
          const node = document.getElementById(heading.id);
          if (node && node.getBoundingClientRect().top <= threshold) {
            current = heading.id;
          }
        }

        setActiveId(current);
      });
    };

    const onResize = () => {
      syncStickyTop();
      updateActiveHeading();
    };

    syncStickyTop();
    updateActiveHeading();
    window.addEventListener('scroll', updateActiveHeading, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', updateActiveHeading);
      window.removeEventListener('resize', onResize);
    };
  }, [headings]);

  function jumpToHeading(id) {
    const isNarrow = window.matchMedia('(max-width: 980px)').matches;
    const disclosure = isNarrow ? document.querySelector('.toc-disclosure') : null;
    if (disclosure && disclosure.open) disclosure.open = false;
    const target = document.getElementById(id);
    if (!target) return;
    const header = document.querySelector('.site-header');
    const toc = document.querySelector('.article-toc-shell');
    const tocHeight = isNarrow ? (toc?.offsetHeight || 0) : 0;
    const offset = (header?.offsetHeight || 0) + tocHeight + 20;
    const top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    target.focus({ preventScroll: true });
    setActiveId(id);
  }

  function toggleGroup(id, currentlyOpen) {
    setOverrides((prev) => ({ ...prev, [id]: !currentlyOpen }));
  }

  function toggleExpandAll() {
    setExpandAll((prev) => !prev);
    setOverrides({});
  }

  if (headings.length === 0) return null;

  return (
    <aside className="article-toc-shell" aria-label="文章目录">
      <details className="article-toc toc-disclosure">
        <summary className="article-toc-kicker">
          <span className="article-toc-kicker-main">
            <FileText size={15} />
            <span>文章目录</span>
            {groups.length > 1 ? <em className="article-toc-count">{groups.length} 章</em> : null}
          </span>
          {activeTitle ? <span className="article-toc-current">{activeTitle}</span> : null}
          <ChevronDown size={15} className="article-toc-caret" aria-hidden="true" />
        </summary>
        {hasSubheadings ? (
          <div className="article-toc-toolbar">
            <span>共 {headings.length} 节 · 点击章节展开</span>
            <button type="button" className="article-toc-expand-btn" onClick={toggleExpandAll}>
              {expandAll ? '仅看主章' : '展开全部'}
            </button>
          </div>
        ) : null}
        <nav className="article-toc-list">
          {groups.map(({ heading, children }) => {
            const hasChildren = children.length > 0;
            const isActive = activeId === heading.id;
            const isActiveGroup = activeGroupId === heading.id;
            const isExpanded = hasChildren && (
              overrides[heading.id] !== undefined ? overrides[heading.id] : (expandAll || isActiveGroup)
            );
            return (
              <div className={`article-toc-group ${isActiveGroup ? 'is-active-group' : ''}`} key={heading.id}>
                <div className="article-toc-row">
                  <button
                    type="button"
                    className={`article-toc-item is-chapter depth-${heading.depth} ${isActive ? 'active' : ''} ${isActiveGroup && !isActive ? 'has-active-child' : ''}`}
                    title={heading.title}
                    onClick={() => {
                      if (hasChildren) {
                        setOverrides((prev) => ({ ...prev, [heading.id]: true }));
                      }
                      jumpToHeading(heading.id);
                    }}
                  >
                    <span>{heading.title}</span>
                  </button>
                  {hasChildren ? (
                    <button
                      type="button"
                      className="article-toc-toggle"
                      aria-label={isExpanded ? `收起${heading.title}` : `展开${heading.title}`}
                      aria-expanded={isExpanded}
                      onClick={() => toggleGroup(heading.id, isExpanded)}
                    >
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  ) : null}
                </div>
                {isExpanded ? (
                  <div className="article-toc-children">
                    {children.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        className={`article-toc-item depth-${child.depth} ${activeId === child.id ? 'active' : ''}`}
                        title={child.title}
                        onClick={() => jumpToHeading(child.id)}
                      >
                        <span>{child.title}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </nav>
      </details>
    </aside>
  );
}

function AiReviewBlock({ review }) {
  if (review?.status !== 'ready' || !review.content) return null;
  const isSage = review.model === '智者评注';
  const paragraphs = String(review.content)
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (isSage) {
    return (
      <section className="ai-review-block is-sage" aria-label="AI 点评与智者寄语">
        <div className="ai-review-title">
          <Feather size={18} />
          <span>AI 点评</span>
          <em className="ai-review-badge">智者长评 · 阅卷寄语</em>
        </div>
        <details open className="ai-review-sage-details">
          <summary className="ai-review-sage-summary">
            <span>致这一年的你</span>
            <ChevronDown size={15} className="ai-review-sage-caret" aria-hidden="true" />
          </summary>
          <div className="ai-review-prose">
            {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          <p className="ai-review-note">循本篇实录而写，愿作回望来路时的一盏小灯。</p>
        </details>
        <small>{review.model} · {formatDate(review.updatedAt)}</small>
      </section>
    );
  }

  return (
    <section className="ai-review-block">
      <div className="ai-review-title">
        <Sparkles size={18} />
        <span>AI 点评</span>
      </div>
      <details>
        <summary>{review.content.slice(0, 95)}… 展开点评</summary>
        {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        <p>依据：本页文章，仅供复盘参考。</p>
      </details>
      <small>{review.model || 'AI'} · {formatDate(review.updatedAt)}</small>
    </section>
  );
}

function GalleryPage() {
  const [mode, setMode] = useState('folder');
  const { loading, error, data } = usePageData(() => api(`/public/albums?mode=${mode}`), [mode]);
  const albums = data?.albums || [];

  if (loading) return <Loading label="正在加载相册" />;
  if (error) return <ErrorView message={error} />;

  return (
    <section className="page-shell gallery-page">
      <div className="page-title row">
        <div>
          <span>Gallery</span>
          <h1>生活相册</h1>
          <p>把喜欢的瞬间，好好收藏。</p>
        </div>
        <div className="segmented">
          <button className={mode === 'folder' ? 'active' : ''} onClick={() => setMode('folder')}><Folder size={17} />文件夹</button>
          <button className={mode === 'date' ? 'active' : ''} onClick={() => setMode('date')}><Calendar size={17} />日期</button>
        </div>
      </div>
      {mode === 'folder' ? (
        <div className="album-wall">
          {albums.map((album) => (
            <section key={album.id || album.date} className="album-group">
              <div className="album-title">
                <h2>{album.title}</h2>
                <p>{album.description}</p>
              </div>
              <PhotoWall photos={album.photos || []} />
            </section>
          ))}
        </div>
      ) : (
        <div className="album-wall">
          {albums.map((group) => (
            <section key={group.date || group.id} className="album-group">
              <div className="album-title">
                <h2>{group.date}</h2>
              </div>
              <PhotoWall photos={group.photos || []} />
            </section>
          ))}
        </div>
      )}
    </section>
  );
}

function PhotoWall({ photos }) {
  return (
    <div className="photo-wall">
      {photos.map((photo) => (
        <figure key={photo.id}>
          <img src={photo.imageUrl} alt={photo.title} />
          <figcaption>
            <strong>{photo.title}</strong>
            <span>{photo.caption || photo.shotAt}</span>
          </figcaption>
        </figure>
      ))}
      {photos.length === 0 ? <EmptyState text="这个相簿还没有照片。" /> : null}
    </div>
  );
}

function MessageBoard({ initialMessages = [] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [form, setForm] = useState({ author: '', content: '' });

  async function submit(event) {
    event.preventDefault();
    const result = await api('/public/messages', { method: 'POST', body: form });
    setMessages([result.message, ...messages]);
    setForm({ author: '', content: '' });
  }

  return (
    <section className="message-board">
      <div className="section-head">
        <span>Message</span>
        <h2>留言板</h2>
        <p>路过也好，常来也好，留句话再走吧。</p>
      </div>
      <form className="message-form" onSubmit={submit}>
        <input value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} placeholder="你的名字" />
        <textarea value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} placeholder="写一条留言" required />
        <IconButton icon={Send}>提交留言</IconButton>
      </form>
      <div className="message-list">
        {messages.map((message) => (
          <div key={message.id} className="message-item">
            <strong>{message.author}</strong>
            <p>{message.content}</p>
            {message.reply ? <blockquote>{message.reply}</blockquote> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function getStudioGreeting(date = new Date()) {
  const h = date.getHours();
  if (h >= 6 && h < 11) return '晨光策展时段 · 适合整理新灵感';
  if (h >= 11 && h < 17) return '午后整理时段 · 岛屿运转平稳';
  if (h >= 17 && h < 21) return '黄昏复盘时段 · 给今天留个注脚';
  return '深夜暗房时段 · 慢下来写几行字';
}

function AdminApp({ navigate }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('analytics');
  const [menuOpen, setMenuOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [studioMode, setStudioMode] = useState(() => {
    try {
      return window.localStorage.getItem('princevlog-studio-mode') === 'darkroom' ? 'darkroom' : 'paper';
    } catch {
      return 'paper';
    }
  });

  useEffect(() => {
    api('/admin/me')
      .then((result) => setUser(result.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('princevlog-studio-mode', studioMode);
    } catch {
      // Ignore storage errors.
    }
  }, [studioMode]);

  async function logout() {
    await api('/admin/logout', { method: 'POST' });
    setUser(null);
  }

  function selectTab(key) {
    setTab(key);
    setMenuOpen(false);
  }

  if (loading) return <Loading label="正在进入策展工作室" />;
  if (!user) return <LoginView onLogin={setUser} error={error} setError={setError} navigate={navigate} />;

  const tabs = [
    { key: 'analytics', code: '01', Icon: BarChart3, label: '数据概览', hint: '访问、内容与地区' },
    { key: 'articles', code: '02', Icon: FileText, label: '文章管理', hint: 'Markdown 与发布状态' },
    { key: 'categories', code: '03', Icon: Layers, label: '分类管理', hint: '主题入口与归档' },
    { key: 'albums', code: '04', Icon: Camera, label: '相册管理', hint: '照片、文件夹与时间线' },
    { key: 'messages', code: '05', Icon: MessageSquare, label: '留言评论', hint: '回复访客互动' },
    { key: 'library', code: '06', Icon: Calendar, label: '生活内容', hint: '短记、年度、作品与旅行' },
    { key: 'backup', code: '07', Icon: Save, label: '数据备份', hint: '导出文字、历史与照片' },
    { key: 'settings', code: '08', Icon: Settings, label: '站点设置', hint: '首页文案与格言' }
  ];
  const activeTab = tabs.find((item) => item.key === tab) || tabs[0];
  const clockLabel = `${clock.getFullYear()}.${String(clock.getMonth() + 1).padStart(2, '0')}.${String(clock.getDate()).padStart(2, '0')} ${String(clock.getHours()).padStart(2, '0')}:${String(clock.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="admin-shell curator-studio" data-studio-mode={studioMode}>
      <aside className={`admin-aside ${menuOpen ? 'is-open' : ''}`}>
        <div className="admin-aside-head">
          <button className="brand admin-brand" onClick={() => navigate('/')}>
            <span className="brand-mark">ML</span>
            <span className="studio-brand-copy">
              <strong>人生群岛</strong>
              <small>CURATOR STUDIO</small>
            </span>
          </button>
          <button className="admin-close" aria-label="关闭后台导航" onClick={() => setMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="studio-live-badge">
          <i aria-hidden="true" />
          <span>ONLINE · 馆长中控台</span>
        </div>

        <nav className={`admin-nav ${menuOpen ? 'is-open' : ''}`} aria-label="后台导航">
          {tabs.map(({ key, code, Icon, label, hint }) => (
            <button key={key} className={tab === key ? 'active' : ''} onClick={() => selectTab(key)}>
              <span className="studio-nav-code">{code}</span>
              <Icon size={17} />
              <span>
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
            </button>
          ))}
        </nav>

        <div className="admin-user-panel">
          <div className="admin-avatar"><UserRound size={19} /></div>
          <div>
            <strong>{user.username}</strong>
            <span>Chief Curator</span>
          </div>
        </div>
        <IconButton icon={LogOut} className="ghost admin-logout" onClick={logout}>退出登录</IconButton>
      </aside>

      {menuOpen ? <button className="admin-scrim" aria-label="关闭后台导航" onClick={() => setMenuOpen(false)} /> : null}

      <div className="admin-workspace">
        <header className="admin-mobile-bar">
          <button className="admin-menu-toggle" aria-label="切换后台导航" onClick={() => setMenuOpen((value) => !value)}>
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <div>
            <span>{activeTab.label}</span>
            <strong>Museum Curator Studio</strong>
          </div>
          <button className="admin-home-button" aria-label="返回前台" onClick={() => navigate('/')}>
            <Home size={18} />
          </button>
        </header>

        <header className="curator-command-strip">
          <div className="curator-strip-left">
            <span className="curator-desk-pill">DESK {activeTab.code} · {activeTab.label}</span>
            <p className="curator-strip-greeting">{getStudioGreeting(clock)}</p>
          </div>
          <div className="curator-strip-right">
            <span className="curator-strip-clock">{clockLabel}</span>
            <button
              type="button"
              className="curator-mode-btn"
              onClick={() => setStudioMode((m) => (m === 'paper' ? 'darkroom' : 'paper'))}
              aria-label={studioMode === 'paper' ? '切换到深夜暗房模式' : '切换到暖纸工作室模式'}
            >
              {studioMode === 'paper' ? <Moon size={14} /> : <Sun size={14} />}
              <span>{studioMode === 'paper' ? '暗房' : '纸昼'}</span>
            </button>
            <button type="button" className="curator-preview-btn" onClick={() => navigate('/')}>
              <Compass size={14} />
              <span>预览人生群岛</span>
            </button>
          </div>
        </header>

        <section className="admin-main">
          {tab === 'analytics' && <AdminAnalyticsPanel />}
          {tab === 'articles' && <AdminArticlesPanel />}
          {tab === 'categories' && <AdminCategoriesPanel />}
          {tab === 'albums' && <AdminAlbumsPanel />}
          {tab === 'messages' && <AdminEngagement />}
          {tab === 'settings' && <AdminSettings />}
          {tab === 'library' && <AdminLibrary />}
          {tab === 'backup' && <BackupPanel />}
        </section>
      </div>
    </div>
  );
}

function LoginView({ onLogin, error, setError, navigate }) {
  const [form, setForm] = useState({ username: 'root', password: '' });
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      const result = await api('/admin/login', { method: 'POST', body: form });
      onLogin(result.user);
    } catch (loginError) {
      setError(loginError.message);
    }
  }

  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return (
    <div className="login-page curator-gateway">
      <div className="gateway-frame">
        <aside className="gateway-atlas-pane" aria-hidden="false">
          <svg className="gateway-radar-svg" viewBox="0 0 420 520" aria-hidden="true">
            <g stroke="#e6c88a" fill="none" opacity="0.22">
              <circle cx="210" cy="240" r="168" strokeDasharray="4 6" />
              <circle cx="210" cy="240" r="118" />
              <circle cx="210" cy="240" r="68" strokeDasharray="2 5" />
              <line x1="20" y1="240" x2="400" y2="240" opacity="0.5" />
              <line x1="210" y1="50" x2="210" y2="430" opacity="0.5" />
              <path d="M126 254 C146 208, 224 186, 282 214 C318 232, 304 286, 250 296 C192 308, 114 290, 126 254 Z" strokeWidth="1.5" opacity="0.7" />
              <path d="M154 252 C170 226, 222 212, 260 228 C282 238, 274 270, 238 278 C198 286, 146 272, 154 252 Z" strokeDasharray="3 4" opacity="0.55" />
            </g>
            <circle cx="210" cy="204" r="5" fill="#e05a2b" className="gateway-beacon" />
            <circle cx="256" cy="244" r="3.5" fill="#eab308" />
            <circle cx="174" cy="264" r="3.5" fill="#38bdf8" />
          </svg>
          <div className="gateway-atlas-top">
            <button type="button" className="brand gateway-brand" onClick={() => navigate('/')}>
              <span className="brand-mark">ML</span>
              <span>人生群岛 · Museum</span>
            </button>
            <span className="gateway-clock">{timeStr}</span>
          </div>
          <div className="gateway-atlas-copy">
            <span>CURATOR GATEWAY · 馆长航标站</span>
            <h2>照看一座持续生长的私人数字博物馆</h2>
            <p>
              在这里维护 2018—2026 的文字档案、相册影像、时间节点、访客留言与全站备份。所有改动实时同步至群岛前台。
            </p>
            <div className="gateway-coords">
              <span>37°30&apos;N WEIHAI</span>
              <span>22°32&apos;N SHENZHEN</span>
              <span>36°40&apos;N JINAN</span>
            </div>
          </div>
        </aside>

        <form className="login-panel gateway-form-pane" onSubmit={submit}>
          <div className="login-icon"><Shield size={24} /></div>
          <span className="gateway-kicker">CURATOR PASS · 策展人验证</span>
          <h1>馆长控制台登录</h1>
          <p className="gateway-sub">请输入管理员凭证以开启馆藏编辑与备份权限。</p>
          <label className="gateway-field">
            <span>管理员账号</span>
            <input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} placeholder="账号" />
          </label>
          <label className="gateway-field">
            <span>通行密钥</span>
            <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="密码" type="password" />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <IconButton icon={Shield} className="gateway-submit-btn">签发通行证并进入</IconButton>
          <button type="button" className="gateway-back-link" onClick={() => navigate('/')}>
            ← 返回人生群岛前台
          </button>
        </form>
      </div>
    </div>
  );
}

function AdminAnalytics() {
  const { loading, error, data } = usePageData(() => api('/admin/analytics'), []);
  if (loading) return <Loading label="正在统计访问数据" />;
  if (error) return <ErrorView message={error} />;
  const analytics = data.analytics;
  const cards = [
    ['请求量', analytics.totalRequests],
    ['访客', analytics.uniqueVisitors],
    ['今日请求', analytics.todayRequests],
    ['文章', analytics.articleCount],
    ['照片', analytics.photoCount],
    ['留言', analytics.messageCount]
  ];

  return (
    <AdminSection title="数据概览" subtitle="请求量、访客、国家、省份和最近 50 条访问记录。">
      <div className="stats-grid">
        {cards.map(([label, value]) => (
          <div className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="admin-columns">
        <DataTable title="最近访问" rows={analytics.recentVisits} columns={['ip', 'country', 'province', 'path', 'createdAt']} />
        <DataTable title="省份排行" rows={analytics.provinceStats} columns={['province', 'count']} />
      </div>
    </AdminSection>
  );
}

function AdminArticles() {
  const empty = { title: '', subtitle: '', slug: '', coverUrl: '', categoryId: '', excerpt: '', content: '# 标题\n\n正文内容', recommended: false, status: 'published' };
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState('');
  const [refresh, setRefresh] = useState(0);
  const { data } = usePageData(async () => {
    const [articles, categories] = await Promise.all([api('/admin/articles'), api('/admin/categories')]);
    return { articles: articles.articles, categories: categories.categories };
  }, [refresh]);

  async function save(event) {
    event.preventDefault();
    await api(editingId ? `/admin/articles/${editingId}` : '/admin/articles', {
      method: editingId ? 'PUT' : 'POST',
      body: form
    });
    setForm(empty);
    setEditingId('');
    setRefresh((value) => value + 1);
  }

  async function uploadCover(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const result = await api('/admin/uploads', { method: 'POST', body: fd });
    setForm({ ...form, coverUrl: result.url });
  }

  async function remove(id) {
    if (!window.confirm('确定删除这篇文章吗？')) return;
    await api(`/admin/articles/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  return (
    <AdminSection title="文章管理" subtitle="编辑 Markdown 正文，设置标题、封面、小标题、分类和推荐。">
      <form className="admin-form" onSubmit={save}>
        <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="标题" required />
        <input value={form.subtitle} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} placeholder="小标题" />
        <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="URL Slug" />
        <select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
          <option value="">未分类</option>
          {(data?.categories || []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <div className="inline-fields">
          <label><input type="checkbox" checked={form.recommended} onChange={(event) => setForm({ ...form, recommended: event.target.checked })} />推荐</label>
          <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
            <option value="published">发布</option>
            <option value="draft">草稿</option>
          </select>
          <label className="file-button"><Upload size={17} />上传封面<input type="file" accept="image/*" onChange={uploadCover} /></label>
        </div>
        <input value={form.coverUrl} onChange={(event) => setForm({ ...form, coverUrl: event.target.value })} placeholder="封面 URL" />
        <input value={form.excerpt} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} placeholder="摘要" />
        <textarea className="markdown-editor" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
        <IconButton icon={Save}>{editingId ? '保存修改' : '新增文章'}</IconButton>
      </form>
      <div className="admin-list">
        {(data?.articles || []).map((article) => (
          <div className="admin-row" key={article.id}>
            <div>
              <strong>{article.title}</strong>
              <span>{article.categoryName} · {article.status} · {article.recommended ? '推荐' : '普通'} · {article.aiReview?.status === 'ready' ? '已点评' : '待点评'}</span>
            </div>
            <div className="row-actions">
              <button onClick={() => { setEditingId(article.id); setForm({ ...empty, ...article }); }}><Edit3 size={17} /></button>
              <button onClick={() => remove(article.id)}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
      </div>
    </AdminSection>
  );
}

function AdminCategories() {
  const [form, setForm] = useState({ name: '', slug: '', description: '' });
  const [editingId, setEditingId] = useState('');
  const [refresh, setRefresh] = useState(0);
  const { data } = usePageData(() => api('/admin/categories'), [refresh]);

  async function save(event) {
    event.preventDefault();
    await api(editingId ? `/admin/categories/${editingId}` : '/admin/categories', {
      method: editingId ? 'PUT' : 'POST',
      body: form
    });
    setForm({ name: '', slug: '', description: '' });
    setEditingId('');
    setRefresh((value) => value + 1);
  }

  async function remove(id) {
    if (!window.confirm('确定删除这个分类吗？相关文章会变成未分类。')) return;
    await api(`/admin/categories/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  return (
    <AdminSection title="分类管理" subtitle="文章可按分类聚合展示，也可在首页进入分类。">
      <form className="admin-form compact-form" onSubmit={save}>
        <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="分类名称" required />
        <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Slug" />
        <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="描述" />
        <IconButton icon={Plus}>{editingId ? '保存分类' : '新增分类'}</IconButton>
      </form>
      <div className="admin-list">
        {(data?.categories || []).map((category) => (
          <div className="admin-row" key={category.id}>
            <div><strong>{category.name}</strong><span>{category.slug} · {category.description}</span></div>
            <div className="row-actions">
              <button onClick={() => { setEditingId(category.id); setForm(category); }}><Edit3 size={17} /></button>
              <button onClick={() => remove(category.id)}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
      </div>
    </AdminSection>
  );
}

function AdminAlbums() {
  const [albumForm, setAlbumForm] = useState({ title: '', folder: '', description: '', coverUrl: '' });
  const [photoForm, setPhotoForm] = useState({ albumId: '', title: '', caption: '', imageUrl: '', shotAt: new Date().toISOString().slice(0, 10) });
  const [refresh, setRefresh] = useState(0);
  const { data } = usePageData(() => api('/admin/albums'), [refresh]);

  async function saveAlbum(event) {
    event.preventDefault();
    await api('/admin/albums', { method: 'POST', body: albumForm });
    setAlbumForm({ title: '', folder: '', description: '', coverUrl: '' });
    setRefresh((value) => value + 1);
  }

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const result = await api('/admin/uploads', { method: 'POST', body: fd });
    setPhotoForm({ ...photoForm, imageUrl: result.url });
  }

  async function savePhoto(event) {
    event.preventDefault();
    await api('/admin/photos', { method: 'POST', body: photoForm });
    setPhotoForm({ albumId: photoForm.albumId, title: '', caption: '', imageUrl: '', shotAt: new Date().toISOString().slice(0, 10) });
    setRefresh((value) => value + 1);
  }

  async function removePhoto(id) {
    await api(`/admin/photos/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  return (
    <AdminSection title="相册管理" subtitle="按文件夹建立相簿，照片还能按拍摄日期自动形成时间墙。">
      <form className="admin-form compact-form" onSubmit={saveAlbum}>
        <input value={albumForm.title} onChange={(event) => setAlbumForm({ ...albumForm, title: event.target.value })} placeholder="相簿名" required />
        <input value={albumForm.folder} onChange={(event) => setAlbumForm({ ...albumForm, folder: event.target.value })} placeholder="文件夹标识" />
        <input value={albumForm.description} onChange={(event) => setAlbumForm({ ...albumForm, description: event.target.value })} placeholder="描述" />
        <input value={albumForm.coverUrl} onChange={(event) => setAlbumForm({ ...albumForm, coverUrl: event.target.value })} placeholder="封面 URL" />
        <IconButton icon={Folder}>新增相簿</IconButton>
      </form>
      <form className="admin-form compact-form" onSubmit={savePhoto}>
        <select value={photoForm.albumId} onChange={(event) => setPhotoForm({ ...photoForm, albumId: event.target.value })} required>
          <option value="">选择相簿</option>
          {(data?.albums || []).map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}
        </select>
        <input value={photoForm.title} onChange={(event) => setPhotoForm({ ...photoForm, title: event.target.value })} placeholder="照片标题" required />
        <input type="date" value={photoForm.shotAt} onChange={(event) => setPhotoForm({ ...photoForm, shotAt: event.target.value })} />
        <label className="file-button"><ImagePlus size={17} />上传照片<input type="file" accept="image/*" onChange={uploadPhoto} /></label>
        <input value={photoForm.imageUrl} onChange={(event) => setPhotoForm({ ...photoForm, imageUrl: event.target.value })} placeholder="照片 URL" required />
        <input value={photoForm.caption} onChange={(event) => setPhotoForm({ ...photoForm, caption: event.target.value })} placeholder="说明" />
        <IconButton icon={Plus}>新增照片</IconButton>
      </form>
      <div className="admin-list">
        {(data?.albums || []).map((album) => (
          <div className="album-admin" key={album.id}>
            <h3>{album.title}</h3>
            <div className="mini-photo-grid">
              {(album.photos || []).map((photo) => (
                <figure key={photo.id}>
                  <img src={photo.imageUrl} alt={photo.title} />
                  <button onClick={() => removePhoto(photo.id)}><Trash2 size={16} /></button>
                </figure>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AdminSection>
  );
}

function AdminToolbar({ meta, children }) {
  return (
    <div className="admin-toolbar">
      <div>
        {meta ? <span>{meta}</span> : null}
      </div>
      <div className="admin-toolbar-actions">{children}</div>
    </div>
  );
}

function AdminModal({ open, title, subtitle, children, onClose, size = '' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="admin-modal-backdrop" onMouseDown={onClose}>
      <div className={`admin-modal ${size}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <header className="admin-modal-head">
          <div>
            <h2>{title}</h2>
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          <button className="admin-modal-close" type="button" aria-label="关闭弹窗" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <div className="admin-modal-body">{children}</div>
      </div>
    </div>
  );
}

function AdminAnalyticsPanel() {
  const { loading, error, data } = usePageData(() => api('/admin/analytics'), []);
  if (loading) return <Loading label="正在统计访问数据" />;
  if (error) return <ErrorView message={error} />;

  const analytics = data.analytics;
  const cards = [
    ['请求量', analytics.totalRequests],
    ['访客', analytics.uniqueVisitors],
    ['今日请求', analytics.todayRequests],
    ['文章', analytics.articleCount],
    ['照片', analytics.photoCount],
    ['留言', analytics.messageCount]
  ];

  return (
    <AdminSection title="数据概览" subtitle="请求量、访客、国家、省份和最近 50 条访问记录。">
      <div className="stats-grid">
        {cards.map(([label, value]) => (
          <div className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="analytics-visual-grid">
        <AdminTrendChart rows={analytics.requestTrend || []} />
        <AdminBarChart title="省份访问排行" rows={(analytics.provinceStats || []).slice(0, 8)} labelKey="province" valueKey="count" />
        <ContentCompositionChart
          rows={[
            { label: '文章', value: analytics.articleCount, tone: 'primary' },
            { label: '照片', value: analytics.photoCount, tone: 'info' },
            { label: '留言', value: analytics.messageCount, tone: 'danger' }
          ]}
        />
      </div>

      <div className="admin-columns">
        <DataTable title="最近访问" rows={analytics.recentVisits || []} columns={['ip', 'country', 'province', 'path', 'createdAt']} />
        <DataTable title="热门路径" rows={analytics.topPaths || []} columns={['path', 'count']} />
      </div>
    </AdminSection>
  );
}

function AdminTrendChart({ rows }) {
  const max = Math.max(1, ...rows.map((row) => Number(row.count || 0)));

  return (
    <div className="analytics-card trend-chart">
      <h3>近 7 天请求趋势</h3>
      <div className="trend-chart-bars">
        {rows.map((row) => {
          const height = Math.max(8, (Number(row.count || 0) / max) * 100);
          return (
            <div className="trend-chart-item" key={row.date}>
              <div className="trend-chart-track">
                <span style={{ height: `${height}%` }} />
              </div>
              <strong>{row.count}</strong>
              <small>{formatShortDate(row.date)}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AdminBarChart({ title, rows, labelKey, valueKey }) {
  const max = Math.max(1, ...rows.map((row) => Number(row[valueKey] || 0)));

  return (
    <div className="analytics-card bar-chart">
      <h3>{title}</h3>
      <div className="bar-chart-list">
        {rows.map((row, index) => {
          const value = Number(row[valueKey] || 0);
          return (
            <div className="bar-chart-row" key={`${row[labelKey]}-${index}`}>
              <span>{row[labelKey]}</span>
              <div className="bar-chart-track">
                <i style={{ width: `${Math.max(4, (value / max) * 100)}%` }} />
              </div>
              <strong>{value}</strong>
            </div>
          );
        })}
        {rows.length === 0 ? <EmptyState text="暂无访问地区数据。" /> : null}
      </div>
    </div>
  );
}

function ContentCompositionChart({ rows }) {
  const total = rows.reduce((sum, row) => sum + Number(row.value || 0), 0);

  return (
    <div className="analytics-card composition-chart">
      <h3>内容构成</h3>
      <div className="composition-stack" aria-label="内容构成小图表">
        {rows.map((row) => (
          <span key={row.label} className={`composition-${row.tone}`} style={{ width: `${total ? (row.value / total) * 100 : 33.33}%` }} />
        ))}
      </div>
      <div className="composition-list">
        {rows.map((row) => (
          <div key={row.label}>
            <span className={`composition-dot composition-${row.tone}`} />
            <strong>{row.value}</strong>
            <small>{row.label}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminArticlesPanel() {
  const empty = { title: '', subtitle: '', slug: '', coverUrl: '', categoryId: '', excerpt: '', content: '# 标题\n\n正文内容', recommended: false, status: 'draft', visibility: 'private', year: '' };
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState('');
  const [modalMode, setModalMode] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const { loading, error, data } = usePageData(async () => {
    const [articles, categories] = await Promise.all([api('/admin/articles'), api('/admin/categories')]);
    return { articles: articles.articles, categories: categories.categories };
  }, [refresh]);
  const articles = data?.articles || [];
  const categories = data?.categories || [];

  function closeModal() {
    setModalMode('');
    setEditingId('');
    setForm(empty);
  }

  function openCreate() {
    setForm(empty);
    setEditingId('');
    setModalMode('create');
  }

  function openEdit(article) {
    setForm({ ...empty, ...article, categoryId: article.categoryId || '', visibility: article.visibility || 'public' });
    setEditingId(article.id);
    setModalMode('edit');
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true); setSaveError('');
    try { await api(editingId ? `/admin/articles/${editingId}` : '/admin/articles', {
      method: editingId ? 'PUT' : 'POST',
      body: form
    });
    await discardWorkingCopy(`article-${editingId || 'new'}`);
    closeModal();
    setRefresh((value) => value + 1);
    } catch (error) { setSaveError(error.message); } finally { setSaving(false); }
  }

  async function uploadCover(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const result = await api('/admin/uploads', { method: 'POST', body: fd });
    setForm((current) => ({ ...current, coverUrl: result.url }));
  }

  async function remove(id) {
    if (!window.confirm('确定删除这篇文章吗？')) return;
    await api(`/admin/articles/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  if (loading) return <Loading label="正在加载文章列表" />;
  if (error) return <ErrorView message={error} />;

  return (
    <AdminSection title="文章管理" subtitle="默认先看列表，新增和编辑都在弹窗中完成。">
      <AdminToolbar meta={`${articles.length} 篇文章`}>
        <IconButton icon={Plus} onClick={openCreate}>新增文章</IconButton>
      </AdminToolbar>

      <div className="admin-list list-first">
        {articles.map((article) => (
          <div className="admin-row" key={article.id}>
            <div>
              <strong>{article.title}</strong>
              <span>{article.categoryName} · {article.status} · {article.visibility === 'private' ? '仅自己' : '公开'} · {article.recommended ? '推荐' : '普通'} · {article.aiReview?.status === 'ready' ? '已点评' : '待点评'}</span>
            </div>
            <div className="row-actions">
              <button type="button" aria-label="编辑文章" onClick={() => openEdit(article)}><Edit3 size={17} /></button>
              <button type="button" aria-label="删除文章" onClick={() => remove(article.id)}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
        {articles.length === 0 ? <EmptyState text="还没有文章，点击右上角新增。" /> : null}
      </div>

      <AdminModal open={Boolean(modalMode)} title={editingId ? '编辑文章' : '新增文章'} subtitle="标题、Slug、分类和正文可一次维护。" size="wide" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={save}>
          <DraftKeeper key={editingId || 'new'} draftKey={`article-${editingId || 'new'}`} form={form} onRestore={setForm} />
          <p role="alert">{saveError}</p><ArticleOptions form={form} setForm={setForm} />
          <RevisionHistory articleId={editingId} onRestore={revision => setForm({ ...empty, ...revision })} />
          <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="标题" required />
          <input value={form.subtitle} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} placeholder="小标题" />
          <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="URL Slug" />
          <select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
            <option value="">未分类</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <div className="inline-fields">
            <label><input type="checkbox" checked={form.recommended} onChange={(event) => setForm({ ...form, recommended: event.target.checked })} />推荐</label>
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              <option value="published">发布</option>
              <option value="draft">草稿</option>
            </select>
            <label className="file-button"><Upload size={17} />上传封面<input type="file" accept="image/*" onChange={uploadCover} /></label>
          </div>
          <input value={form.coverUrl} onChange={(event) => setForm({ ...form, coverUrl: event.target.value })} placeholder="封面 URL" />
          <input value={form.excerpt} onChange={(event) => setForm({ ...form, excerpt: event.target.value })} placeholder="摘要" />
          <textarea className="markdown-editor" value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} />
          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save} disabled={saving}>{saving ? '正在保存…' : editingId ? '保存修改' : '新增文章'}</IconButton>
          </div>
        </form>
      </AdminModal>
    </AdminSection>
  );
}

function AdminCategoriesPanel() {
  const empty = { name: '', slug: '', description: '' };
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState('');
  const [modalMode, setModalMode] = useState('');
  const [refresh, setRefresh] = useState(0);
  const { loading, error, data } = usePageData(() => api('/admin/categories'), [refresh]);
  const categories = data?.categories || [];

  function closeModal() {
    setModalMode('');
    setEditingId('');
    setForm(empty);
  }

  function openCreate() {
    setForm(empty);
    setEditingId('');
    setModalMode('create');
  }

  function openEdit(category) {
    setForm({ ...empty, ...category });
    setEditingId(category.id);
    setModalMode('edit');
  }

  async function save(event) {
    event.preventDefault();
    await api(editingId ? `/admin/categories/${editingId}` : '/admin/categories', {
      method: editingId ? 'PUT' : 'POST',
      body: form
    });
    closeModal();
    setRefresh((value) => value + 1);
  }

  async function remove(id) {
    if (!window.confirm('确定删除这个分类吗？相关文章会变成未分类。')) return;
    await api(`/admin/categories/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  if (loading) return <Loading label="正在加载分类列表" />;
  if (error) return <ErrorView message={error} />;

  return (
    <AdminSection title="分类管理" subtitle="默认展示分类列表，新增和编辑使用同一个弹窗。">
      <AdminToolbar meta={`${categories.length} 个分类`}>
        <IconButton icon={Plus} onClick={openCreate}>新增分类</IconButton>
      </AdminToolbar>

      <div className="admin-list list-first">
        {categories.map((category) => (
          <div className="admin-row" key={category.id}>
            <div><strong>{category.name}</strong><span>{category.slug} · {category.description || '暂无描述'}</span></div>
            <div className="row-actions">
              <button type="button" aria-label="编辑分类" onClick={() => openEdit(category)}><Edit3 size={17} /></button>
              <button type="button" aria-label="删除分类" onClick={() => remove(category.id)}><Trash2 size={17} /></button>
            </div>
          </div>
        ))}
        {categories.length === 0 ? <EmptyState text="还没有分类，点击右上角新增。" /> : null}
      </div>

      <AdminModal open={Boolean(modalMode)} title={editingId ? '编辑分类' : '新增分类'} subtitle="填写分类名、Slug 和描述。" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={save}>
          <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="分类名称" required />
          <input value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="Slug" />
          <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="描述" />
          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save}>{editingId ? '保存分类' : '新增分类'}</IconButton>
          </div>
        </form>
      </AdminModal>
    </AdminSection>
  );
}

function AdminAlbumsPanel() {
  const emptyAlbum = { title: '', folder: '', description: '', coverUrl: '', visibility: 'private' };
  const emptyPhoto = { albumId: '', title: '', caption: '', imageUrl: '', shotAt: new Date().toISOString().slice(0, 10) };
  const [albumForm, setAlbumForm] = useState(emptyAlbum);
  const [photoForm, setPhotoForm] = useState(emptyPhoto);
  const [editingAlbumId, setEditingAlbumId] = useState('');
  const [editingPhotoId, setEditingPhotoId] = useState('');
  const [modalMode, setModalMode] = useState('');
  const [selectedPhotoFiles, setSelectedPhotoFiles] = useState([]);
  const [refresh, setRefresh] = useState(0);
  const { loading, error, data } = usePageData(() => api('/admin/albums'), [refresh]);
  const albums = data?.albums || [];

  function closeModal() {
    setModalMode('');
    setAlbumForm(emptyAlbum);
    setPhotoForm((current) => ({ ...emptyPhoto, albumId: current.albumId }));
    setEditingAlbumId('');
    setEditingPhotoId('');
    setSelectedPhotoFiles([]);
  }

  function openAlbumCreate() {
    setAlbumForm(emptyAlbum);
    setEditingAlbumId('');
    setModalMode('album');
  }

  function openAlbumEdit(album) {
    setAlbumForm({ ...emptyAlbum, ...album, visibility: album.visibility || 'public' });
    setEditingAlbumId(album.id);
    setModalMode('album');
  }

  function openPhotoCreate(albumId = photoForm.albumId) {
    setPhotoForm({ ...emptyPhoto, albumId: albumId || '' });
    setEditingPhotoId('');
    setSelectedPhotoFiles([]);
    setModalMode('photo');
  }

  function openPhotoEdit(photo) {
    setPhotoForm({ ...emptyPhoto, ...photo, albumId: photo.albumId || '' });
    setEditingPhotoId(photo.id);
    setSelectedPhotoFiles([]);
    setModalMode('photo');
  }

  async function saveAlbum(event) {
    event.preventDefault();
    await api(editingAlbumId ? `/admin/albums/${editingAlbumId}` : '/admin/albums', {
      method: editingAlbumId ? 'PUT' : 'POST',
      body: albumForm
    });
    closeModal();
    setRefresh((value) => value + 1);
  }

  function choosePhotoFiles(event) {
    const files = Array.from(event.target.files || []);
    setSelectedPhotoFiles(files.map((file) => ({
      file,
      title: titleFromFile(file.name),
      caption: ''
    })));
  }

  function updateSelectedPhoto(index, patch) {
    setSelectedPhotoFiles((files) => files.map((item, itemIndex) => (
      itemIndex === index ? { ...item, ...patch } : item
    )));
  }

  async function uploadSinglePhoto(file) {
    const fd = new FormData();
    fd.append('file', file);
    return api('/admin/uploads', { method: 'POST', body: fd });
  }

  async function savePhoto(event) {
    event.preventDefault();
    if (editingPhotoId) {
      await api(`/admin/photos/${editingPhotoId}`, { method: 'PUT', body: photoForm });
    } else if (selectedPhotoFiles.length > 0) {
      await Promise.all(selectedPhotoFiles.map(async (item) => {
        const uploaded = await uploadSinglePhoto(item.file);
        return api('/admin/photos', {
          method: 'POST',
          body: {
            albumId: photoForm.albumId,
            shotAt: photoForm.shotAt,
            imageUrl: uploaded.url,
            title: item.title || titleFromFile(item.file.name),
            caption: item.caption
          }
        });
      }));
    } else {
      await api('/admin/photos', { method: 'POST', body: photoForm });
    }
    closeModal();
    setRefresh((value) => value + 1);
  }

  async function removeAlbum(id) {
    if (!window.confirm('确定删除这个相册吗？相册内照片也会删除。')) return;
    await api(`/admin/albums/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  async function removePhoto(id) {
    if (!window.confirm('确定删除这张照片吗？')) return;
    await api(`/admin/photos/${id}`, { method: 'DELETE' });
    setRefresh((value) => value + 1);
  }

  if (loading) return <Loading label="正在加载相册列表" />;
  if (error) return <ErrorView message={error} />;

  return (
    <AdminSection title="相册管理" subtitle="默认查看相册和照片，新增内容从右上角进入弹窗。">
      <AdminToolbar meta={`${albums.length} 个相册`}>
        <IconButton icon={Folder} onClick={openAlbumCreate}>新增相册</IconButton>
        <IconButton icon={ImagePlus} onClick={() => openPhotoCreate()}>新增照片</IconButton>
      </AdminToolbar>

      <div className="admin-list album-list-first">
        {albums.map((album) => (
          <div className="album-admin" key={album.id}>
            <div className="album-admin-head">
              <div>
                <h3>{album.title}</h3>
                <p>{album.folder} · {album.description || '暂无描述'}</p>
              </div>
              <div className="row-actions">
                <button type="button" aria-label="给相册新增照片" onClick={() => openPhotoCreate(album.id)}><ImagePlus size={17} /></button>
                <button type="button" aria-label="编辑相册" onClick={() => openAlbumEdit(album)}><Edit3 size={17} /></button>
                <button type="button" aria-label="删除相册" onClick={() => removeAlbum(album.id)}><Trash2 size={17} /></button>
              </div>
            </div>
            <div className="photo-admin-list">
              {(album.photos || []).map((photo) => (
                <div className="photo-admin-row" key={photo.id}>
                  <img src={photo.imageUrl} alt={photo.title} />
                  <div>
                    <strong>{photo.title}</strong>
                    <span>{photo.shotAt} · {photo.caption || '暂无说明'}</span>
                  </div>
                  <div className="row-actions">
                    <button type="button" aria-label="编辑照片" onClick={() => openPhotoEdit(photo)}><Edit3 size={17} /></button>
                    <button type="button" aria-label="删除照片" onClick={() => removePhoto(photo.id)}><Trash2 size={17} /></button>
                  </div>
                </div>
              ))}
              {(album.photos || []).length === 0 ? <EmptyState text="这个相册还没有照片。" /> : null}
            </div>
          </div>
        ))}
        {albums.length === 0 ? <EmptyState text="还没有相册，点击右上角新增。" /> : null}
      </div>

      <AdminModal open={modalMode === 'album'} title={editingAlbumId ? '编辑相册' : '新增相册'} subtitle="填写相册名、文件夹标识、描述和封面。" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={saveAlbum}>
          <VisibilitySelect value={albumForm.visibility} onChange={visibility => setAlbumForm({ ...albumForm, visibility })} />
          <input value={albumForm.title} onChange={(event) => setAlbumForm({ ...albumForm, title: event.target.value })} placeholder="相册名" required />
          <input value={albumForm.folder} onChange={(event) => setAlbumForm({ ...albumForm, folder: event.target.value })} placeholder="文件夹标识" />
          <input value={albumForm.description} onChange={(event) => setAlbumForm({ ...albumForm, description: event.target.value })} placeholder="描述" />
          <input value={albumForm.coverUrl} onChange={(event) => setAlbumForm({ ...albumForm, coverUrl: event.target.value })} placeholder="封面 URL" />
          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save}>{editingAlbumId ? '保存相册' : '新增相册'}</IconButton>
          </div>
        </form>
      </AdminModal>

      <AdminModal open={modalMode === 'photo'} title={editingPhotoId ? '编辑照片' : '新增照片'} subtitle="可一次选择多张图片，并统一设置相册和日期。" size="wide" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={savePhoto}>
          <div className="photo-batch-top">
            <select value={photoForm.albumId} onChange={(event) => setPhotoForm({ ...photoForm, albumId: event.target.value })} required>
              <option value="">选择相册</option>
              {albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}
            </select>
            <input type="date" value={photoForm.shotAt} onChange={(event) => setPhotoForm({ ...photoForm, shotAt: event.target.value })} />
            {!editingPhotoId ? (
              <label className="file-button"><ImagePlus size={17} />选择图片<input type="file" accept="image/*" multiple onChange={choosePhotoFiles} /></label>
            ) : null}
          </div>

          {selectedPhotoFiles.length > 0 ? (
            <div className="photo-batch-list">
              {selectedPhotoFiles.map((item, index) => (
                <div className="photo-batch-row" key={`${item.file.name}-${index}`}>
                  <span>{item.file.name}</span>
                  <input value={item.title} onChange={(event) => updateSelectedPhoto(index, { title: event.target.value })} placeholder="标题" />
                  <input value={item.caption} onChange={(event) => updateSelectedPhoto(index, { caption: event.target.value })} placeholder="说明" />
                </div>
              ))}
            </div>
          ) : (
            <>
              <input value={photoForm.title} onChange={(event) => setPhotoForm({ ...photoForm, title: event.target.value })} placeholder="照片标题" required />
              <input value={photoForm.imageUrl} onChange={(event) => setPhotoForm({ ...photoForm, imageUrl: event.target.value })} placeholder="照片 URL" required />
              <input value={photoForm.caption} onChange={(event) => setPhotoForm({ ...photoForm, caption: event.target.value })} placeholder="说明" />
            </>
          )}

          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save}>{editingPhotoId ? '保存照片' : '新增照片'}</IconButton>
          </div>
        </form>
      </AdminModal>
    </AdminSection>
  );
}

function formatShortDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function titleFromFile(name) {
  return String(name || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim() || '未命名照片';
}

function AdminEngagement() {
  const [refresh, setRefresh] = useState(0);
  const { data } = usePageData(async () => {
    const [comments, messages] = await Promise.all([api('/admin/comments'), api('/admin/messages')]);
    return { comments: comments.comments, messages: messages.messages };
  }, [refresh]);

  async function reply(kind, id) {
    const value = window.prompt('输入回复内容');
    if (!value) return;
    await api(`/admin/${kind}/${id}/reply`, { method: 'PUT', body: { reply: value } });
    setRefresh((next) => next + 1);
  }

  async function remove(kind, id) {
    await api(`/admin/${kind}/${id}`, { method: 'DELETE' });
    setRefresh((next) => next + 1);
  }

  return (
    <AdminSection title="留言与评论" subtitle="查看用户留言和文章评论，并直接回复。">
      <div className="admin-columns">
        <EngagementList title="文章评论" kind="comments" rows={data?.comments || []} onReply={reply} onRemove={remove} />
        <EngagementList title="首页留言" kind="messages" rows={data?.messages || []} onReply={reply} onRemove={remove} />
      </div>
    </AdminSection>
  );
}

function EngagementList({ title, kind, rows, onReply, onRemove }) {
  return (
    <div className="engagement-list">
      <h3>{title}</h3>
      {rows.map((row) => (
        <div className="engagement-item" key={row.id}>
          <strong>{row.author}</strong>
          <p>{row.content}</p>
          {row.articleTitle ? <small>{row.articleTitle}</small> : null}
          {row.reply ? <blockquote>{row.reply}</blockquote> : null}
          <div className="row-actions">
            <button onClick={() => onReply(kind, row.id)}><Reply size={16} /></button>
            <button onClick={() => onRemove(kind, row.id)}><Trash2 size={16} /></button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminSettings() {
  const [form, setForm] = useState({ siteTitle: '', heroSubtitle: '', ownerName: '', mottoes: '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    api('/admin/settings').then((result) => {
      const settings = result.settings;
      setForm({
        siteTitle: settings.siteTitle || '',
        heroSubtitle: settings.heroSubtitle || '',
        ownerName: settings.ownerName || '',
        mottoes: (settings.mottoes || []).join('\n')
      });
    });
  }, []);

  async function save(event) {
    event.preventDefault();
    await api('/admin/settings', {
      method: 'PUT',
      body: { ...form, mottoes: form.mottoes.split('\n') }
    });
    setMessage('已保存');
    setTimeout(() => setMessage(''), 1600);
  }

  return (
    <AdminSection title="站点设置" subtitle="首页标题、副标题和渐隐人生格言都在这里维护。">
      <form className="admin-form" onSubmit={save}>
        <input value={form.siteTitle} onChange={(event) => setForm({ ...form, siteTitle: event.target.value })} placeholder="站点标题" />
        <input value={form.ownerName} onChange={(event) => setForm({ ...form, ownerName: event.target.value })} placeholder="作者名" />
        <textarea value={form.heroSubtitle} onChange={(event) => setForm({ ...form, heroSubtitle: event.target.value })} placeholder="首页副标题" />
        <textarea value={form.mottoes} onChange={(event) => setForm({ ...form, mottoes: event.target.value })} placeholder="每行一句人生格言" />
        <IconButton icon={Save}>保存设置</IconButton>
        {message ? <span className="success-text">{message}</span> : null}
      </form>
    </AdminSection>
  );
}

function AdminSection({ title, subtitle, children }) {
  return (
    <div className="admin-section">
      <header>
        <span>Admin</span>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </header>
      {children}
    </div>
  );
}

function DataTable({ title, rows, columns }) {
  return (
    <div className="data-table">
      <h3>{title}</h3>
      <table>
        <thead>
          <tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || `${title}-${index}`}>
              {columns.map((column) => <td key={column}>{column === 'createdAt' ? formatDateTime(row[column]) : row[column]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Loading({ label }) {
  return <div className="state-view"><div className="loader" /><p>{label}</p></div>;
}

function ErrorView({ message }) {
  return <div className="state-view error"><p>{message}</p></div>;
}

function EmptyState({ text }) {
  return <div className="empty-state">{text}</div>;
}

function App() {
  const [route, setRoute] = useState(routeFromLocation());

  useEffect(() => {
    const onPop = () => setRoute(routeFromLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to) => {
    window.history.pushState(null, '', `${BASE_PATH}${to}`);
    setRoute(routeFromLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return <Shell route={route} navigate={navigate} />;
}

const root = import.meta.hot?.data?.root || createRoot(document.getElementById('root'));
if (import.meta.hot?.data) import.meta.hot.data.root = root;
root.render(<App />);
