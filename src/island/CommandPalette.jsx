import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  FileText,
  House,
  BookOpenText,
  MapPin,
  NotebookPen,
  Clock,
  Compass,
  Headphones,
  Moon,
  Palette,
  Search,
  Sparkles,
  Stamp,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
  X,
} from 'lucide-react';
import { useModalFocus } from '../site.js';
import { DAY_PERIODS, ISLAND_ZONES } from './config.js';
import { YEAR_CHRONICLE } from './yearChronicle.js';

/**
 * Curator's Command Palette (Ctrl+K / Cmd+K).
 * Instant keyboard navigation to any island zone, 2018–2026 year warp,
 * day/night period, color theme, passport, soundscape, codex, or ticket.
 */
export function CommandPalette({ open, ...props }) {
  return open ? <SearchDialog {...props} /> : null;
}

function SearchDialog({
  library,
  libraryError,
  treasureEnabled = true,
  onClose,
  navigate,
  onTravelYear,
  onSetPeriod,
  onSetTheme,
  onOpenCodex,
  onOpenTicket,
  onOpenPassport,
  onOpenSoundscape,
  unlocked = false,
}) {
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState('');
  const dialogRef = useModalFocus(true, onClose, 'input');
  const listRef = useRef(null);
  const composing = useRef(false);
  const term = query.trim();

  const items = useMemo(() => {
    const list = [];
    const route = (id, title, sub, path, Icon, group, keywords = '') => {
      list.push({ id, title, sub, Icon, group, keywords, run: () => navigate(path) });
    };
    const latest = (library?.articles || []).filter(article => article.slug && article.title);
    for (const article of latest) {
      if (article.astraTitle) {
        route('review-' + article.id, article.astraTitle, '评《' + article.title + '》',
          '/article/' + encodeURIComponent(article.slug) + '#astra', BookOpenText, '评价',
          [article.astraQuote, article.year, 'GPT-6.3-Astra的评价'].join(' '));
      }
      route('article-' + article.id, article.title,
        [article.year, article.categoryName, article.subtitle || article.excerpt].filter(Boolean).join(' · '),
        '/article/' + encodeURIComponent(article.slug), FileText, '文章',
        [article.excerpt, article.categoryName, article.year, article.slug].join(' '));
    }
    for (const album of library?.albums || []) {
      route('album-' + album.id, album.title, [album.photos?.length + ' 张照片', album.description].filter(Boolean).join(' · '),
        '/gallery?album=' + encodeURIComponent(album.id), Camera, '相册');
    }
    for (const trip of library?.trips || []) {
      route('trip-' + trip.id, trip.title, [trip.place, trip.date].filter(Boolean).join(' · '),
        '/trip/' + encodeURIComponent(trip.id), MapPin, '旅行');
    }
    for (const archive of library?.years || []) {
      route('archive-' + archive.year, archive.title, archive.theme, '/year/' + archive.year, BookOpen, '年度档案', archive.year);
    }
    route('home', '人生放映厅', '选一年，读一段故事', '/', House, '展区', '首页 主页 年记');
    route('map', '逛岛', '探索 3D 人生群岛', '/island', Compass, '展区', '地图 水獭');
    route('reviews', 'Astra 评价', '按年份和主题查找文章评价', '/articles?view=reviews', BookOpenText, '展区', 'GPT-6.3-Astra的评价');
    route('years', '年度档案', '按年份翻阅记录', '/years', Clock, '展区', '年终 总结 年鉴');
    route('moments', '此刻', '按月份翻阅生活短记', '/moments', NotebookPen, '展区', '随手记');
    route('trips', '旅行故事', '沿途的文字和影像', '/trips', MapPin, '展区', '游记');
    route('projects', '作品与折腾', '做过的项目和小工具', '/projects', BookOpen, '展区', '项目');

    ISLAND_ZONES.forEach((z) => {
      if (z.id === 'mist' && !treasureEnabled) return;
      const locked = z.id === 'mist' && !unlocked;
      list.push({
        id: `zone-${z.id}`,
        group: '展区',
        title: ({ forest: '文章 · 思想森林', bay: '相册 · 记忆海湾', dock: '关于我 · 中央码头', lighthouse: '时间轴 · 时间灯塔' })[z.id] || z.name,
        sub: locked ? '需集齐 10 件展品解锁' : z.shortDesc,
        keywords: `${z.name} ${z.enName} ${z.code} ${z.badge} ${z.route}`.toLowerCase(),
        Icon: Compass,
        accent: z.accent,
        run: () => (locked ? onOpenCodex?.() : navigate?.(z.route)),
      });
    });

    list.push(
      {
        id: 'act-passport',
        group: '工具',
        title: '登岛护照',
        sub: '查看六大展区打卡邮戳与探险家等级',
        keywords: 'passport 护照 集章 邮戳 打卡'.toLowerCase(),
        Icon: Stamp,
        accent: '#0f766e',
        run: () => onOpenPassport?.(),
      },
      {
        id: 'act-soundscape',
        group: '工具',
        title: '环境音与声景',
        sub: '海风轻浪 · 林间细雨 · 壁炉暖光（实时合成）',
        keywords: 'soundscape audio 白噪音 声音 海浪 雨声 壁炉'.toLowerCase(),
        Icon: Headphones,
        accent: '#0284c7',
        run: () => onOpenSoundscape?.(),
      },
      {
        id: 'act-codex',
        group: '工具',
        title: '探索图鉴',
        sub: '查看失踪展品线索与收集进度',
        keywords: 'codex 图鉴 寻宝 展品 线索'.toLowerCase(),
        Icon: Sparkles,
        accent: '#d97706',
        run: () => onOpenCodex?.(),
      },
      {
        id: 'act-ticket',
        group: '工具',
        title: '访客纪念票',
        sub: '支持生成 PNG 纪念票图片下载',
        keywords: 'ticket 门票 纪念票 png'.toLowerCase(),
        Icon: Ticket,
        accent: '#e05a2b',
        run: () => onOpenTicket?.(),
      }
    );

    Object.entries(YEAR_CHRONICLE).forEach(([yr, meta]) => {
      list.push({
        id: `year-${yr}`,
        group: '时间机器',
        title: `${yr} · ${meta.subtitle}`,
        sub: `${meta.era} · ${meta.city}`,
        keywords: `${yr} ${meta.era} ${meta.subtitle} ${meta.city} ${(meta.tags || []).join(' ')}`.toLowerCase(),
        Icon: Clock,
        accent: meta.palette?.accent || '#dc4a2d',
        run: () => onTravelYear?.(yr),
      });
    });

    const periodIcons = { morning: Sunrise, afternoon: Sun, dusk: Sunset, night: Moon };
    Object.values(DAY_PERIODS).forEach((p) => {
      list.push({
        id: `period-${p.id}`,
        group: '天色与氛围',
        title: `切换全岛天色：${p.label}`,
        sub: `同步切换 3D 岛屿与 Living Atlas 光影`,
        keywords: `天色 昼夜 ${p.label} ${p.id}`.toLowerCase(),
        Icon: periodIcons[p.id] || Sun,
        accent: '#0284c7',
        run: () => onSetPeriod?.(p.id),
      });
    });

    [
      { id: 'sage', label: '晨光海屿（默认暖纸）' },
      { id: 'sky', label: '晴空蓝（海风清透）' },
      { id: 'peach', label: '日落珊瑚（暖橘手账）' },
    ].forEach((t) => {
      list.push({
        id: `theme-${t.id}`,
        group: '天色与氛围',
        title: `切换纸张配色：${t.label}`,
        sub: '即时应用全站主题色板',
        keywords: `主题 配色 theme ${t.id} ${t.label}`.toLowerCase(),
        Icon: Palette,
        accent: '#e05a2b',
        run: () => onSetTheme?.(t.id),
      });
    });

    list.push({
      id: 'route-admin',
      group: '工具',
      title: '进入馆长策展后台（/admin）',
      sub: '管理文章、相册、短记与访问洞察',
      keywords: 'admin 后台 控制台 策展'.toLowerCase(),
      Icon: BookOpen,
      accent: '#17211d',
      run: () => navigate?.('/admin'),
    });

    return treasureEnabled ? list : list.filter(item => item.id !== 'act-codex');
  }, [library, treasureEnabled, navigate, onOpenCodex, onOpenPassport, onOpenSoundscape, onOpenTicket, onSetPeriod, onSetTheme, onTravelYear, unlocked]);

  const filtered = useMemo(() => {
    const q = term.toLowerCase();
    if (!q) {
      const shortcuts = ['zone-forest', 'reviews', 'map', 'zone-bay', 'years', 'zone-lighthouse', 'moments', 'projects',
        'trips', 'zone-dock', 'zone-bazaar', 'act-codex', 'act-passport', 'act-ticket', 'act-soundscape'];
      return shortcuts.map(id => items.find(item => item.id === id)).filter(Boolean);
    }
    const terms = q.split(/\s+/);
    const matches = [];
    for (const item of items) {
      const title = item.title.toLowerCase();
      const extra = [item.keywords, item.sub, item.group].join(' ').toLowerCase();
      const groupMatch = terms.every(part => title.includes(part) || extra.includes(part));
      const rank = title === q ? 0 : title.startsWith(q) ? 1 : title.includes(q) ? 2 : extra.includes(q) ? 3 : groupMatch ? 4 : -1;
      if (rank >= 0) matches.push({ item, rank });
    }
    const results = matches.sort((a, b) => a.rank - b.rank).slice(0, 15).map(match => match.item);
    results.push({
      id: 'full-text',
      group: '全文',
      title: '在文章中搜索“' + term + '”',
      sub: '查找标题、摘要与正文',
      Icon: Search,
      run: () => navigate('/articles?' + new URLSearchParams({ search: term })),
    });
    return results;
  }, [items, term, navigate]);
  const activeIdx = Math.max(0, filtered.findIndex(item => item.id === activeId));

  function choose(item) {
    onClose();
    item.run();
  }

  function handleKey(event) {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveId(filtered[(activeIdx + step + filtered.length) % filtered.length].id);
    } else if (event.key === 'Enter' && filtered[activeIdx]) {
      event.preventDefault();
      choose(filtered[activeIdx]);
    }
  }

  useEffect(() => {
    listRef.current?.children[activeIdx]?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIdx, term]);

  const status = !term ? '快捷入口' : filtered.length > 1
    ? '找到 ' + (filtered.length - 1) + ' 条相关内容'
    : libraryError ? '暂时无法加载馆藏，可继续搜索文章'
      : library ? '没有直接匹配，试试全文搜索' : '正在查找馆藏…';

  return (
    <div className="island-modal-backdrop cmd-backdrop" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="island-modal cmd-palette"
        role="dialog"
        aria-modal="true"
        aria-label="全岛搜索与指令"
        onMouseDown={event => event.stopPropagation()}
      >
        <div className="cmd-input-row">
          <Search size={21} className="cmd-search-icon" aria-hidden="true" />
          <input
            type="text"
            role="combobox"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            maxLength={120}
            onChange={event => { setQuery(event.target.value); setActiveId(''); }}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            onKeyDown={handleKey}
            placeholder="搜索文章、评价、相册或指令"
            aria-label="搜索文章、评价、相册或指令"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="island-search-results"
            aria-activedescendant={'island-result-' + activeIdx}
          />
          <button type="button" className="cmd-close-x" aria-label="关闭搜索" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="cmd-results-meta" role="status">{status}</div>
        <div className="cmd-results" role="listbox" aria-label="搜索结果" ref={listRef} id="island-search-results">
          {filtered.map((item, idx) => {
            const Icon = item.Icon;
            const active = idx === activeIdx;
            return (
              <button
                key={item.id}
                id={'island-result-' + idx}
                type="button"
                role="option"
                aria-selected={active}
                tabIndex={-1}
                className={'cmd-item' + (active ? ' is-active' : '')}
                style={{ '--cmd-accent': item.accent }}
                onMouseMove={() => setActiveId(item.id)}
                onMouseDown={event => event.preventDefault()}
                onClick={() => choose(item)}
              >
                <span className="cmd-item-icon"><Icon size={18} aria-hidden="true" /></span>
                <span className="cmd-item-copy">
                  <strong>{item.title}</strong>
                  {item.sub && <small>{item.sub}</small>}
                </span>
                <span className="cmd-item-group">{item.group}</span>
                <ArrowRight size={15} className="cmd-item-arrow" />
              </button>
            );
          })}
        </div>
        <footer className="cmd-footer">
          <span>↑ ↓ 选择　 Enter 打开　 Esc 关闭</span>
          <span>Ctrl / ⌘ + K</span>
        </footer>
      </div>
    </div>
  );
}
