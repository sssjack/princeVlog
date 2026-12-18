import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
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
import { DAY_PERIODS, ISLAND_ZONES } from './config.js';
import { YEAR_CHRONICLE } from './yearChronicle.js';

/**
 * Curator's Command Palette (Ctrl+K / Cmd+K).
 * Instant keyboard navigation to any island zone, 2018–2026 year warp,
 * day/night period, color theme, passport, soundscape, codex, or ticket.
 */
export function CommandPalette({
  open,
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
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);

  const items = useMemo(() => {
    const list = [];

    ISLAND_ZONES.forEach((z) => {
      const locked = z.id === 'mist' && !unlocked;
      list.push({
        id: `zone-${z.id}`,
        group: '六大展区',
        title: z.name,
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
        group: '馆长工具',
        title: '打开我的登岛集章护照',
        sub: '查看六大展区打卡邮戳与探险家等级',
        keywords: 'passport 护照 集章 邮戳 打卡'.toLowerCase(),
        Icon: Stamp,
        accent: '#0f766e',
        run: () => onOpenPassport?.(),
      },
      {
        id: 'act-soundscape',
        group: '馆长工具',
        title: '群岛环境声景混音台',
        sub: '海风轻浪 · 林间细雨 · 壁炉暖光（实时合成）',
        keywords: 'soundscape audio 白噪音 声音 海浪 雨声 壁炉'.toLowerCase(),
        Icon: Headphones,
        accent: '#0284c7',
        run: () => onOpenSoundscape?.(),
      },
      {
        id: 'act-codex',
        group: '馆长工具',
        title: '个人探索图鉴（10 件展品）',
        sub: '查看失踪展品线索与收集进度',
        keywords: 'codex 图鉴 寻宝 展品 线索'.toLowerCase(),
        Icon: Sparkles,
        accent: '#d97706',
        run: () => onOpenCodex?.(),
      },
      {
        id: 'act-ticket',
        group: '馆长工具',
        title: '领取 / 保存今日访客纪念票',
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
        group: '时间机器跃迁',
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
      group: '馆长工具',
      title: '进入馆长策展后台（/admin）',
      sub: '管理文章、相册、短记与访问洞察',
      keywords: 'admin 后台 控制台 策展'.toLowerCase(),
      Icon: BookOpen,
      accent: '#17211d',
      run: () => navigate?.('/admin'),
    });

    return list;
  }, [navigate, onOpenCodex, onOpenPassport, onOpenSoundscape, onOpenTicket, onSetPeriod, onSetTheme, onTravelYear, unlocked]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items.filter((item) => item.keywords.includes(q) || item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q)).slice(0, 14);
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        const chosen = filtered[activeIdx];
        onClose?.();
        chosen.run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIdx, onClose]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  return (
    <div className="island-modal-backdrop cmd-backdrop" onMouseDown={onClose}>
      <div
        className="island-modal cmd-palette"
        role="dialog"
        aria-modal="true"
        aria-label="全岛快速指令台"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="cmd-input-row">
          <Search size={18} className="cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入展区、年份（如 2022）、声景、护照或天色…"
            aria-label="搜索指令或展区"
          />
          <kbd className="cmd-esc">ESC</kbd>
          <button type="button" className="cmd-close-x" aria-label="关闭指令台" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="cmd-results" role="listbox">
          {filtered.length === 0 ? (
            <div className="cmd-empty">没有匹配的指令，试试输入「2022」「声景」「护照」或「夜晚」。</div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.Icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`cmd-item ${active ? 'is-active' : ''}`}
                  style={{ '--cmd-accent': item.accent }}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onClose?.();
                    item.run();
                  }}
                >
                  <span className="cmd-item-icon"><Icon size={16} /></span>
                  <span className="cmd-item-copy">
                    <strong>{item.title}</strong>
                    <small>{item.sub}</small>
                  </span>
                  <span className="cmd-item-group">{item.group}</span>
                  <ArrowRight size={14} className="cmd-item-arrow" />
                </button>
              );
            })
          )}
        </div>

        <footer className="cmd-footer">
          <span>↑↓ 选择 · Enter 直达 · ESC 关闭</span>
          <span>CURATOR&apos;S COMPASS · Ctrl/⌘ + K</span>
        </footer>
      </div>
    </div>
  );
}
