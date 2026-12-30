import React, { useMemo, useState } from 'react';
import { ArrowRight, Calendar, Camera, FileText, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { getCuratedArticle } from './yearChronicle.js';
import { storyImage } from '../cinema/frames.js';

const BASE = (import.meta.env.BASE_URL || '/princevlog/').replace(/\/$/, '');
const HEX_HASH_RE = /^[0-9a-f]{16,}$/i;

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function DefaultLink({ to, className = '', children }) {
  const href = `${BASE}${to}`;
  function handleClick(e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    window.history.pushState(null, '', href);
    const pop = typeof PopStateEvent === 'function' ? new PopStateEvent('popstate') : new Event('popstate');
    window.dispatchEvent(pop);
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }
  return <a href={href} className={className} onClick={handleClick}>{children}</a>;
}

/**
 * Deterministic daily random exhibit drawn from live public articles & photos.
 * Seeded by local YYYY-MM-DD so refreshing preserves the day's selection.
 * Never fabricates facts; sanitizes raw MD5-hex photo filenames.
 */
export function DailyExhibit({ articles = [], albums = [], LinkComponent = DefaultLink }) {
  const todayKey = useMemo(() => getTodayKey(), []);
  const [offset, setOffset] = useState(0);

  const pool = useMemo(() => {
    const items = [];
    const nonPlaceholder = (articles || []).filter(
      (a) => a?.slug && !(String(a.slug).includes('2026') && (a.readingMinutes || 0) <= 1 && (articles.length > 2))
    );
    const artSource = nonPlaceholder.length ? nonPlaceholder : (articles || []);

    artSource.forEach((a, idx) => {
      if (!a?.slug || !a?.title) return;
      const meta = getCuratedArticle(a, idx);
      items.push({
        key: `art:${a.slug}`,
        kind: 'article',
        code: meta.isAnnual ? meta.code : `DOC.${String(idx + 1).padStart(2, '0')}`,
        title: a.title,
        subtitle: meta.isAnnual ? meta.subtitle : (a.subtitle || ''),
        zoneName: '思想森林',
        zoneCode: 'EX-02',
        dateLabel: meta.yearKey || (a.updatedAt ? String(a.updatedAt).slice(0, 10) : ''),
        intro: meta.hook || a.excerpt || '打开这篇真实档案，继续阅读。',
        to: `/article/${a.slug}`,
        cta: '阅读这篇展品',
        accent: meta.palette?.accent || '#15803d',
        bg: meta.palette?.bg || '#d0f0da',
        bg2: meta.palette?.bg2 || '#84cfa0',
        ink: meta.palette?.ink || '#0d2616',
        era: meta.era || a.categoryName || '文字档案',
        city: meta.city || '',
        yearKey: meta.yearKey || (a.year ? String(a.year) : ''),
        coverUrl: storyImage(a, meta.yearKey),
        tags: meta.tags || [],
      });
    });

    (albums || []).forEach((album) => {
      const photos = album?.photos || [];
      photos.forEach((photo, idx) => {
        if (!photo?.imageUrl) return;
        const rawTitle = String(photo.title || '').trim();
        const isHash = !rawTitle || HEX_HASH_RE.test(rawTitle);
        // Prefer nicely titled photos; still sanitize if included
        const cleanTitle = isHash ? `${album.title} · 馆藏瞬间 #${idx + 1}` : rawTitle;
        if (isHash && photos.some((p) => p?.title && !HEX_HASH_RE.test(String(p.title).trim()))) {
          return;
        }
        items.push({
          key: `photo:${album.id}:${photo.id || idx}`,
          kind: 'photo',
          code: `IMG.${String(idx + 1).padStart(2, '0')}`,
          title: cleanTitle,
          subtitle: album.title || '生活相册',
          zoneName: '记忆海湾',
          zoneCode: 'EX-03',
          dateLabel: photo.shotAt ? String(photo.shotAt).slice(0, 10) : '',
          intro: photo.caption || album.description || `收录于《${album.title}》相册的一张真实生活切片。`,
          to: `/gallery?album=${encodeURIComponent(album.id)}`,
          cta: '前往相册观赏',
          accent: '#0284c7',
          bg: '#cce8f6',
          bg2: '#7cbce0',
          ink: '#0c2130',
          imageUrl: photo.imageUrl,
          tags: [album.title, '生活切片'].filter(Boolean),
        });
      });
    });

    // Sort stably by key so insertion order cannot shift today's deterministic pick
    items.sort((a, b) => a.key.localeCompare(b.key));
    return items;
  }, [articles, albums]);

  if (!pool.length) return null;

  const baseIdx = hashString(`museum-daily-${todayKey}`) % pool.length;
  const activeIdx = (baseIdx + offset) % pool.length;
  const item = pool[activeIdx];
  const isToday = offset === 0;
  const displayDate = todayKey.replace(/-/g, '.');

  function flipAnother() {
    if (pool.length <= 1) return;
    setOffset((prev) => (prev + 1) % pool.length);
  }

  return (
    <section
      className="feature-width daily-exhibit-section"
      data-island-zone={item.kind === 'photo' ? 'bay' : 'forest'}
      aria-label="每日随机展览"
    >
      <div className="daily-exhibit-card" style={{ '--daily-accent': item.accent }}>
        <div className="daily-exhibit-media">
          {item.kind === 'photo' || item.coverUrl ? (
            <div className="daily-photo-frame">
              <img src={item.imageUrl || item.coverUrl} alt={item.title} loading="lazy" decoding="async" />
              <span className="daily-media-stamp">
                {item.kind === 'photo' ? <Camera size={12} /> : <FileText size={12} />}
                {item.code}
              </span>
            </div>
          ) : (
            <div
              className="daily-type-plate"
              style={{
                background: `linear-gradient(135deg, ${item.bg} 0%, ${item.bg2} 100%)`,
                color: item.ink,
              }}
              aria-hidden="true"
            >
              <span className="daily-plate-kicker">{item.code} · {item.era}</span>
              <strong>{item.yearKey || item.title.slice(0, 4)}</strong>
              <small>{item.city || 'MUSEUM ARCHIVE'}</small>
            </div>
          )}
        </div>

        <div className="daily-exhibit-body">
          <div className="daily-exhibit-top">
            <span className="daily-badge">
              <Sparkles size={13} />
              {isToday ? `每日随机展览 · ${displayDate}` : `临时翻看 · 展品 ${activeIdx + 1}/${pool.length}`}
            </span>
            <span className="daily-meta-code">
              {item.code} · {item.zoneName}
              {item.dateLabel ? ` · ${item.dateLabel}` : ''}
            </span>
          </div>

          <h3>{item.title}</h3>
          {item.subtitle ? <p className="daily-exhibit-sub">{item.subtitle}</p> : null}
          <p className="daily-exhibit-intro">{item.intro}</p>

          {item.tags.length > 0 ? (
            <div className="daily-exhibit-tags">
              {item.tags.slice(0, 3).map((t) => (
                <em key={t}>{t}</em>
              ))}
            </div>
          ) : null}

          <div className="daily-exhibit-actions">
            <LinkComponent to={item.to} className="solid-link daily-cta">
              {item.cta} <ArrowRight size={15} />
            </LinkComponent>
            {pool.length > 1 ? (
              <button type="button" className="daily-flip-btn" onClick={flipAnother}>
                <Shuffle size={14} /> 随便翻一件
              </button>
            ) : null}
            {!isToday ? (
              <button type="button" className="daily-reset-btn" onClick={() => setOffset(0)}>
                <RotateCcw size={13} /> 回到今日
              </button>
            ) : null}
            <span className="daily-seed-note">
              <Calendar size={12} /> 每日按日期自动更新 · 刷新保持一致
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
