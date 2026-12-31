import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpenText, ChevronDown, Clock3, History, LayoutGrid, List, Search, Shuffle, SlidersHorizontal, X } from 'lucide-react';
import { ReviewCollection } from '../cinema/ReviewCollection.jsx';
import { isReviewView } from '../cinema/readingAnchors.js';
import { YEAR_CHRONICLE, getCuratedArticle } from '../island/yearChronicle.js';
import { HiddenRelicButton } from '../island/HiddenRelicButton.jsx';
import { useRecentReads } from '../island/treasure.js';
import { goToRoute, replaceSiteQuery, useDisclosureMenu, useLoad, useSiteQuery } from '../site.js';
import { CollectionEmpty, ExhibitHeading, SiteLink, Status, StoryCard, getArchiveSpan, pickCardVariant } from './Collection.jsx';

const ARCHIVE_THEMES = [
  { id: 'shenzhen', label: '深圳岁月', re: /深圳|深漂|南下|南方/ },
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

function readFilters(query) {
  const params = new URLSearchParams(query);
  return {
    search: params.get('search') || '',
    year: params.get('year') || '',
    category: params.get('category') || '',
  };
}

function searchParams(filters) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) {
    if (value.trim()) params.set(name, value.trim());
  }
  return params;
}

function SearchForm({ applied, options, onApply, onClear, reviews }) {
  const [filters, setFilters] = useState(applied);
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef(null);
  const hasFilters = Object.values(filters).some(Boolean);
  const activeCount = Number(Boolean(applied.year)) + Number(Boolean(applied.category));

  useEffect(() => setFilters(applied), [applied]);

  function collapse() {
    if (expanded) {
      setExpanded(false);
      trigger.current?.focus({ preventScroll: true });
    }
  }

  return (
    <form
      className="article-filters"
      role="search"
      aria-label="查找文章"
      onKeyDown={event => {
        if (event.key === 'Escape' && expanded && !event.nativeEvent.isComposing) {
          event.preventDefault();
          setFilters(applied);
          collapse();
        }
      }}
      onSubmit={event => {
        event.preventDefault();
        onApply(filters);
        collapse();
      }}
    >
      <label className="search-field">
        <Search size={19} aria-hidden="true" />
        <input type="search" aria-label="关键词" enterKeyHint="search"
          placeholder={reviews ? '搜索评价和原文' : '搜索标题、摘要和正文'}
          value={filters.search}
          onChange={event => setFilters({ ...filters, search: event.target.value })} />
      </label>
      <button type="button" className="filter-drawer-toggle" ref={trigger}
        aria-controls="archive-fields" aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal size={16} />筛选{activeCount ? ' ' + activeCount : ''}
      </button>
      <div className="archive-fields" id="archive-fields" data-expanded={expanded}>
        <select aria-label="年份" value={filters.year}
          onChange={event => setFilters({ ...filters, year: event.target.value })}>
          <option value="">全部年份</option>
          {filters.year && !options.years.includes(filters.year) && <option>{filters.year}</option>}
          {options.years.map(year => <option key={year}>{year}</option>)}
        </select>
        <select aria-label="分类" value={filters.category}
          onChange={event => setFilters({ ...filters, category: event.target.value })}>
          <option value="">全部分类</option>
          {filters.category && !options.categories.some(c => c.slug === filters.category) &&
            <option value={filters.category}>未找到该分类</option>}
          {options.categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      <button className="archive-submit" type="submit">查找</button>
      <button type="button" className="archive-reset" disabled={!hasFilters && !Object.values(applied).some(Boolean)}
        onClick={() => { setFilters(readFilters('')); onClear(); collapse(); }}>重置</button>
    </form>
  );
}

function ReadingHistory({ recent }) {
  const menu = useDisclosureMenu();
  return (
    <details className="archive-history" ref={menu}>
      <summary><Clock3 size={16} /> 最近阅读 <ChevronDown size={14} /></summary>
      <div>
        {recent.items.slice(0, 4).map(item => (
          <SiteLink key={item.slug} to={`/article/${encodeURIComponent(item.slug)}`}>
            <span>{item.title}</span><ArrowRight size={15} />
          </SiteLink>
        ))}
        <button type="button" onClick={recent.clear}>清空记录</button>
      </div>
    </details>
  );
}

function ArchiveYears({ onOpenTimeMachine }) {
  return (
    <nav className="archive-storyline" aria-label="年度故事线">
      <span className="archive-storyline-label"><History size={16} /> 年度故事线</span>
      <div className="archive-storyline-track">
        {Object.entries(YEAR_CHRONICLE).map(([year, meta]) => (
          <button key={year} type="button" className="storyline-node"
            style={{ '--node-accent': meta.palette.accent }} title={meta.subtitle}
            onClick={() => onOpenTimeMachine(year)}>
            <i aria-hidden="true" />
            <strong>{year}</strong>
            <small>{meta.era.split(' · ')[1] || meta.era}</small>
          </button>
        ))}
      </div>
      <SiteLink className="archive-years-link" to="/years">年度档案 <ArrowRight size={15} /></SiteLink>
    </nav>
  );
}

function ArticleRows({ articles }) {
  return (
    <div className="article-rows">
      {articles.map(article => (
        <article key={article.id}>
          <SiteLink to={`/article/${encodeURIComponent(article.slug)}`}>
            <time>{article.year}</time>
            <h2>{article.title}</h2>
            <span>{article.categoryName || '未分类'}</span>
            <small>{article.isTeaser ? '预告' : `${article.readingMinutes || 1} 分钟`}</small>
            <ArrowRight size={17} />
          </SiteLink>
        </article>
      ))}
    </div>
  );
}

export function SearchArticles({ soundEnabled = false, onNotify, onOpenTimeMachine } = {}) {
  const query = useSiteQuery();
  const filters = useMemo(() => readFilters(query), [query]);
  const params = new URLSearchParams(query);
  const activeTheme = params.get('theme') || '';
  const reviews = isReviewView(params);
  const [rows, setRows] = useState(() => {
    try { return localStorage.getItem('pv-article-view') === 'list'; } catch { return false; }
  });
  const state = useLoad(`/public/articles?${searchParams(filters)}`);
  const [options, setOptions] = useState({ years: [], categories: [] });
  const recent = useRecentReads();

  useEffect(() => {
    if (state.data) setOptions({ years: state.data.years || [], categories: state.data.categories || [] });
  }, [state.data]);

  function setView(list) {
    setRows(list);
    try { localStorage.setItem('pv-article-view', list ? 'list' : 'grid'); } catch { /* Session only */ }
  }

  function apply(nextFilters, theme = '', showReviews = reviews) {
    const next = searchParams(nextFilters);
    if (theme) next.set('theme', theme);
    if (showReviews) next.set('view', 'reviews');
    replaceSiteQuery('/articles', next);
  }

  const results = useMemo(() => {
    const records = state.data?.articles || [];
    const all = reviews
      ? records.filter(article => article.astraTitle)
        .sort((a, b) => Number(a.readingMinutes === 1) - Number(b.readingMinutes === 1))
      : records;
    const themes = ARCHIVE_THEMES.map(theme => ({ ...theme, articles: [] }));
    for (const article of all) {
      const text = articleThemeText(article);
      for (const theme of themes) if (theme.re.test(text)) theme.articles.push(article);
    }
    const active = themes.find(t => t.id === activeTheme);
    return {
      articles: active ? active.articles : all,
      themes: themes.filter(t => t.articles.length >= 2 || t === active),
      active,
    };
  }, [state.data, activeTheme, reviews]);
  const { articles, themes, active } = results;

  function readRandom() {
    if (!articles.length) return;
    const complete = articles.filter(article => !article.isTeaser);
    const pool = complete.length ? complete : articles;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onNotify?.(`为你选了《${pick.title}》`, 2800);
    goToRoute(`/article/${encodeURIComponent(pick.slug)}`);
  }

  const clear = () => apply(readFilters(''));
  const applied = Object.entries(filters).filter(([, value]) => value);
  const filtered = applied.length || active;
  return (
    <section className="page-shell collection-page archive-page">
      <ExhibitHeading zoneId="forest" title={reviews ? 'GPT-6.3-Astra的评价' : '文字档案'}>
        <HiddenRelicButton exhibitId="hidden-notebook" soundEnabled={soundEnabled} onNotify={onNotify} />
      </ExhibitHeading>
      <div role="group" className="archive-modes" aria-label="档案类型">
        <button type="button" aria-pressed={!reviews} onClick={() => apply(filters, activeTheme, false)}>全部文章</button>
        <button type="button" aria-pressed={reviews} onClick={() => apply(filters, activeTheme, true)}><BookOpenText size={16} /> Astra 评价</button>
      </div>
      <SearchForm reviews={reviews} applied={filters} options={options} onApply={apply} onClear={clear} />
      {applied.length > 0 && (
        <div className="applied-filters" role="group" aria-label="已选条件">
          {applied.map(([key, value]) => {
            const name = key === 'category' ? options.categories.find(c => c.slug === value)?.name || value : value;
            return <button type="button" key={key} onClick={() => apply({ ...filters, [key]: '' }, activeTheme)}
              aria-label={`移除${name}筛选`}><span>{name}</span><X size={14} /></button>;
          })}
        </div>
      )}
      <Status state={state} />
      {state.data && (
        <>
          {themes.length > 0 && (
            <div className="archive-themes" role="group" aria-label="主题关联线索">
              {themes.map(t => (
                <button key={t.id} type="button"
                  className={`archive-theme-pill ${active === t ? 'active' : ''}`}
                  aria-pressed={active === t} onClick={() => apply(filters, active === t ? '' : t.id)}>
                  {t.label} <em>{t.articles.length}</em>
                </button>
              ))}
            </div>
          )}
          <div className="archive-result-bar">
            <p role="status">找到 {articles.length} {reviews ? '篇评价' : '篇文章'}</p>
            <div className="archive-result-actions">
              {recent.items.length > 0 && <ReadingHistory recent={recent} />}
              {!reviews && articles.length > 1 && (
                <button type="button" className="archive-random-btn" onClick={readRandom}>
                  <Shuffle size={16} /> 随机读一篇
                </button>
              )}
              {!reviews && !!articles.length && <div className="archive-display" role="group" aria-label="文章视图">
                <button type="button" aria-pressed={!rows} aria-label="卡片视图" title="卡片视图" onClick={() => setView(false)}><LayoutGrid size={17} /></button>
                <button type="button" aria-pressed={rows} aria-label="列表视图" title="列表视图" onClick={() => setView(true)}><List size={18} /></button>
              </div>}
            </div>
          </div>
          {!articles.length ? (
            <CollectionEmpty title={reviews ? (filtered ? '没有匹配的评价' : '还没有公开的评价') : filtered ? '没有匹配的文章' : '这里还没有公开文章'}
              description={filtered ? '可以换个关键词，或移除上面的筛选条件。' : '先去时间灯塔读一段往事。'}>
              {filtered ? <button type="button" onClick={clear}>清除筛选 <ArrowRight size={16} /></button>
                : <SiteLink to="/years">去时间灯塔 <ArrowRight size={16} /></SiteLink>}
            </CollectionEmpty>
          ) : reviews ? <ReviewCollection articles={articles} Link={SiteLink} /> : rows ? <ArticleRows articles={articles} /> : (
            <div className="story-grid is-balanced">
              {articles.map((article, idx) => (
                <StoryCard key={article.id} article={article} index={idx}
                  variant={pickCardVariant(article)} spanClass={getArchiveSpan(idx, articles.length)}
                  exhibitCode={`EXH-${String(idx + 1).padStart(3, '0')}`} />
              ))}
            </div>
          )}
          {onOpenTimeMachine && <ArchiveYears onOpenTimeMachine={onOpenTimeMachine} />}
        </>
      )}
    </section>
  );
}
