import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Clock3, Compass } from 'lucide-react';
import { getZoneById } from '../island/config.js';
import { YEAR_CAPTIONS, YEAR_CHRONICLE, getCuratedArticle, isAnnualArticle } from '../island/yearChronicle.js';
import { frameFor, storyImage } from '../cinema/frames.js';
import { BASE, goToRoute } from '../site.js';
import { createTiltHandlers } from '../motion.js';
import lighthouse from '../assets/time-voyage.webp';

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
    goToRoute(to);
  }
  return (
    <a className={className} href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
export function Status({ state }) {
  return state.loading ? (
    <p role="status" className="feature-status">
      正在整理记录…
    </p>
  ) : state.error ? (
    <p role="alert" className="feature-status">
      {state.error}
      {state.retry && <button type="button" className="quiet-link" onClick={state.retry}>重新加载</button>}
    </p>
  ) : null;
}

/** Orphan-free spans for a 6-column grid: 3 per row, remainder 1 -> full-width, remainder 2 -> halves. */
export function getArchiveSpan(idx, total) {
  const rem = total % 3;
  if (rem === 1 && idx === total - 1) return 'span-6';
  if (rem === 2 && idx >= total - 2) return 'span-3';
  return 'span-2';
}

export function pickCardVariant(article) {
  const meta = getCuratedArticle(article);
  if (meta.isAnnual) return 'annual';
  if (article.coverUrl) return 'photo';
  return 'manuscript';
}

export function Cover({ article, detail = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [article.coverUrl]);
  const annual = isAnnualArticle(article);
  const technical = /技术|编程|开发|Java/i.test(article.categoryName || '');
  const meta = getCuratedArticle(article);
  const frame = annual && frameFor(meta.yearKey);
  if (frame?.image && !failed) {
    return (
      <div className={`cover-frame cinema-cover ${detail ? 'is-detail' : ''}`}>
        <img className="story-cover" src={detail ? frame.image : frame.preview} alt=""
          style={{ objectPosition: frame.position || '72%' }}
          loading={detail ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />
        <time dateTime={meta.yearKey}>{meta.yearKey}</time>
      </div>
    );
  }
  if (article.coverUrl && !failed && !technical)
    return (
      <div className={`cover-frame ${detail ? 'is-detail' : ''}`}>
        <img
          className="story-cover"
          src={storyImage(article, meta.yearKey, detail)}
          alt=""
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
      <SiteLink to={`/article/${encodeURIComponent(article.slug)}`}>
        <Cover article={article} />
        <div className="story-card-body">
          <small className="story-card-kicker">
            <span>{meta.code}</span>
            <i>·</i>
            <span>{article.categoryName || '未分类'}</span>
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
            <span>{article.isTeaser ? '预告' : `${article.readingMinutes || 1} 分钟阅读`}{article.astraTitle && ' · 附 Astra 评价'}</span>
            <ArrowRight size={14} className="story-card-arrow" aria-hidden="true" />
          </span>
        </div>
      </SiteLink>
    </article>
  );
}


export function ExhibitHeading({ zoneId, title, back = '/', backLabel = '人生群岛', children }) {
  const zone = getZoneById(zoneId);
  return (
    <header className="collection-heading">
      <nav aria-label="所在位置">
        <SiteLink to={back}><ArrowLeft size={15} />{backLabel}</SiteLink>
        <ChevronRight size={14} aria-hidden="true" />
        <span>{zone.name}</span>
        <small>{zone.code}</small>
      </nav>
      <div className="collection-heading-main">
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  );
}

export function CollectionEmpty({ title, description, children }) {
  return (
    <div className="collection-empty">
      <Compass aria-hidden="true" size={30} />
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      <div className="collection-actions">
        {children || <SiteLink to="/articles">去读文章 <ArrowRight size={16} /></SiteLink>}
      </div>
    </div>
  );
}

// These public captions belong to the same time machine as the home page.
// No archive link is produced from a caption alone.
export function YearStories({ onOpenTimeMachine, timeline = false, compact = false }) {
  return (
    <div className={'year-stories' + (compact ? ' is-compact' : '')}>
      <button className="voyage-banner" type="button" onClick={() => onOpenTimeMachine('2021')}>
        <img src={lighthouse} alt="" width="1659" height="948" />
        <span className="voyage-banner-copy">
          <small>2018 — 2026</small>
          <strong>人生时间机器</strong>
          <span><Clock3 size={17} /> 选择年份，读一段往事 <ArrowRight size={17} /></span>
        </span>
      </button>
      {!compact && (
        <section className="year-fragments" aria-label="年度故事">
          <h2>{timeline ? '时间轴还没有节点，先读几段往事' : '年度故事'}</h2>
          <div>
            {Object.entries(YEAR_CAPTIONS).map(([year, [title]]) => (
              <button key={year} type="button" onClick={() => onOpenTimeMachine(year)}
                style={{ '--story-accent': YEAR_CHRONICLE[year].palette.accent }}>
                <time>{year}</time><span>{title}</span><ArrowRight size={16} />
              </button>
            ))}
          </div>
        </section>
      )}
      {timeline && <SiteLink className="collection-more" to="/articles"><BookOpen size={17} /> 浏览全部文章 <ArrowRight size={16} /></SiteLink>}
    </div>
  );
}
