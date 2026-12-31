import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Bot,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Columns2,
  Database,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileJson,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  LayoutGrid,
  List,
  Lock,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Reply,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserRound,
  Wand2,
  X,
} from 'lucide-react';
import { ArticleOptions, RevisionHistory, VisibilitySelect } from './LibraryEditor.jsx';
import { DraftKeeper, discardWorkingCopy } from './DraftKeeper.jsx';
export { AdminLibrary } from './LibraryEditor.jsx';
import './editor.css';
import { RADIO_BROADCASTS } from '../island/config.js';

import { BASE as BASE_PATH, request as studioApi, useModalFocus } from '../site.js';

function formatBytes(bytes = 0) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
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

function suggestSlug(title) {
  return String(title || '')
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\u4e00-\u9fa5-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

async function uploadImageFile(file) {
  const fd = new FormData();
  fd.append('file', file);
  const res = await studioApi('/admin/uploads', { method: 'POST', body: fd });
  return res.url;
}

/* ── Shared Primitives ── */

export function StudioToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="studio-toast-stack" aria-live="polite">
      {toasts.map((item) => (
        <div key={item.id} className={`studio-toast is-${item.tone || 'info'}`} role="status">
          {item.tone === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span style={{ flex: 1 }}>{item.text}</span>
          <button
            type="button"
            aria-label="关闭通知"
            onClick={() => onDismiss(item.id)}
            style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: 2 }}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmText = '确认删除', danger = true, onConfirm, onCancel }) {
  const dialogRef = useModalFocus(open, onCancel, '.admin-secondary-button');
  if (!open) return null;
  return (
    <div className="admin-modal-backdrop" onMouseDown={onCancel}>
      <div
        className="admin-modal studio-confirm-modal"
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="admin-modal-head">
          <div>
            <h2>{title}</h2>
          </div>
          <button className="admin-modal-close" type="button" aria-label="关闭确认框" onClick={onCancel}>
            <X size={17} />
          </button>
        </header>
        <div className="admin-modal-body">
          <p className="studio-confirm-copy">{message}</p>
          <div className="modal-actions">
            <button type="button" className="admin-secondary-button" onClick={onCancel}>
              取消
            </button>
            <button
              type="button"
              className={`studio-chip-btn ${danger ? 'is-danger' : 'is-primary'}`}
              style={{ height: 40, padding: '0 16px' }}
              onClick={onConfirm}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const COLUMN_LABELS = {
  ip: '访客 IP',
  country: '国家/地区',
  province: '省份/城市',
  path: '访问路径',
  createdAt: '访问时间',
  count: '请求次数',
};

function StudioDataTable({ title, rows, columns, emptyText = '暂无数据', extra = null }) {
  return (
    <div className="data-table">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 16px', background: 'var(--studio-surface-2)', borderBottom: '1px solid var(--studio-border)' }}>
        <h3 style={{ margin: 0, padding: 0, border: 0, background: 'transparent' }}>{title}</h3>
        {extra}
      </div>
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{COLUMN_LABELS[column] || column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--studio-muted)' }}>
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={row.id || `${title}-${index}`}>
                {columns.map((column) => (
                  <td key={column}>
                    {column === 'createdAt' ? formatDateTime(row[column]) : row[column]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

/* ── 01. Dashboard Overview (Actionable + AI Health + Analytics) ── */

export function DashboardOverview({
  overview,
  onJumpTab,
  onRefreshOverview,
  notify,
  AdminSection,
  AdminTrendChart,
  AdminBarChart,
  ContentCompositionChart,
}) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [visitQuery, setVisitQuery] = useState('');
  const [busyAi, setBusyAi] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studioApi('/admin/analytics');
      setAnalytics(res.analytics);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  async function triggerBackfill() {
    setBusyAi('astra');
    try {
      const res = await studioApi('/admin/articles/astra-reviews/backfill', { method: 'POST' });
      if (!res.configured) {
        notify('Astra 评价未启用，请检查服务端配置', 'error');
      } else if (res.queued === 0) {
        notify(`暂无需要补齐的 Astra 评价`, 'success');
      } else {
        notify(`已将 ${res.queued} 篇公开文章加入 Astra 评价队列`, 'success');
      }
      onRefreshOverview?.();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusyAi('');
    }
  }

  async function triggerTimelineRefresh() {
    setBusyAi('timeline');
    try {
      await studioApi('/admin/ai/refresh-timeline', { method: 'POST' });
      notify('已触发年度时间轴 AI 洞察与标题重算，稍后刷新生效', 'success');
      onRefreshOverview?.();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setBusyAi('');
    }
  }

  const filteredVisits = useMemo(() => {
    const list = analytics?.recentVisits || [];
    const q = visitQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      `${row.ip} ${row.country} ${row.province} ${row.path}`.toLowerCase().includes(q)
    );
  }, [analytics, visitQuery]);

  if (loading && !analytics) return <div className="state-view"><div className="loader" /><p>正在汇总馆藏与访问数据</p></div>;
  if (error && !analytics) return <div className="state-view error" role="alert">
    <p>{error}</p><button className="studio-chip-btn" type="button" onClick={loadAnalytics}>重新加载</button>
  </div>;

  const unrepliedTotal = (overview?.badges?.unrepliedComments || 0) + (overview?.badges?.unrepliedMessages || 0);
  const draftCount = overview?.badges?.draftArticles || 0;
  const { astraReady = 0, astraEligible = 0 } = overview?.aiReviewStats || {};
  const missingReviews = Math.max(0, astraEligible - astraReady);
  const aiPct = astraEligible ? Math.round((astraReady / astraEligible) * 100) : 0;

  const cards = [
    { label: '累计请求量', value: analytics.totalRequests, sub: `今日新增 ${analytics.todayRequests}` },
    { label: '独立访客 IP', value: analytics.uniqueVisitors, sub: `覆盖 ${(analytics.provinceStats || []).length} 个地区` },
    { label: '文章藏品', value: analytics.articleCount, sub: `累计阅读 ${overview?.totals?.totalArticleViews ?? 0} 次` },
    { label: '相册照片', value: analytics.photoCount, sub: `共 ${analytics.albumCount} 本相册` },
    { label: '评论与留言', value: (analytics.commentCount || 0) + (analytics.messageCount || 0), sub: unrepliedTotal ? `${unrepliedTotal} 条待回复` : '全部已回复' },
    { label: '生活记录', value: (overview?.totals?.moments || 0) + (overview?.totals?.years || 0) + (overview?.totals?.projects || 0) + (overview?.totals?.trips || 0), sub: '短记·年度·作品·旅行' },
  ];

  return (
    <AdminSection title="数据概览" subtitle="请求量、访客、国家、省份和最近 50 条访问记录。">
      {/* Actionable Curator Todos + Quick Launch */}
      <div className="studio-action-banner">
        <div className="studio-todo-chips">
          <button
            type="button"
            className={`studio-todo-chip ${unrepliedTotal > 0 ? 'is-alert' : 'is-ok'}`}
            onClick={() => onJumpTab('messages', { engagementFilter: 'unreplied' })}
          >
            <MessageSquare size={14} />
            {unrepliedTotal > 0 ? `${unrepliedTotal} 条留言/评论待回复` : '访客互动已全部回复'}
          </button>
          <button
            type="button"
            className={`studio-todo-chip ${draftCount > 0 ? 'is-alert' : 'is-ok'}`}
            onClick={() => onJumpTab('articles', { statusFilter: 'draft' })}
          >
            <FileText size={14} />
            {draftCount > 0 ? `${draftCount} 篇草稿待完善` : '无积压文章草稿'}
          </button>
          {overview?.ai?.astraEnabled && missingReviews > 0 ? (
            <button type="button" className="studio-todo-chip is-alert" onClick={triggerBackfill} disabled={!overview?.ai?.configured || Boolean(busyAi)}>
              <Sparkles size={14} />
              {missingReviews} 篇文章待生成 Astra 评价
            </button>
          ) : null}
        </div>
        <div className="studio-quick-actions">
          <button type="button" className="studio-chip-btn is-primary" onClick={() => onJumpTab('articles', { openCreate: true })}>
            <Plus size={14} /> 写新文章
          </button>
          <button type="button" className="studio-chip-btn" onClick={() => onJumpTab('albums', { openPhoto: true })}>
            <ImagePlus size={14} /> 传照片
          </button>
          <button type="button" className="studio-chip-btn" onClick={() => onJumpTab('settings')}>
            <Sliders size={14} /> 展馆配置
          </button>
          <button
            type="button"
            className="studio-chip-btn"
            disabled={loading}
            onClick={async () => {
              const [activity, stats] = await Promise.all([loadAnalytics(), onRefreshOverview?.()]);
              if (activity && stats !== false) notify('仪表盘数据已刷新', 'info');
              else notify('部分数据未能刷新，请稍后重试。', 'error');
            }}
          >
            <RefreshCw size={14} /> {loading ? '刷新中…' : '刷新'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stats-grid">
        {cards.map((card) => (
          <div className="stat-card" key={card.label}>
            <span>{card.label}</span>
            <strong>{card.value}</strong>
            <small>{card.sub}</small>
          </div>
        ))}
      </div>

      {/* AI Curator Engine Health Bar */}
      <div className="studio-ai-panel" data-configured={Boolean(overview?.ai?.configured)}>
        <div className="studio-ai-head">
          <div className="studio-ai-icon"><Bot size={20} /></div>
          <div>
            <strong>
              {overview?.ai?.configured ? (overview.ai.astraEnabled ? 'GPT-6.3-Astra的评价' : '文章评价已停用') : 'AI 服务未配置'}
            </strong>
            <small>
              {overview?.ai?.configured
                ? `问答及时间轴 · ${overview.ai.model} ｜ 年度洞察 ${overview.timelineInsightStatus === 'ready' ? '已就绪' : overview.timelineInsightStatus === 'failed' ? '异常' : '待生成'}`
                : '请在服务器 .env 中配置 APIYI_LLM_API_KEY 以启用自动评价与问答'}
            </small>
          </div>
        </div>
        {overview?.ai?.configured && <><div className="studio-ai-meter">
          <div className="studio-ai-meter-top">
            <span>{overview.ai.astraEnabled ? '公开文章 · Astra 评价覆盖率' : 'Astra 自动评价已停用'}</span>
            <strong>{astraReady} / {astraEligible} ({aiPct}%)</strong>
          </div>
          <div className="studio-progress-bar">
            <i style={{ width: `${aiPct}%` }} />
          </div>
        </div>
        <div className="studio-ai-actions">
          <button type="button" className="studio-chip-btn" disabled={!overview.ai.astraEnabled || Boolean(busyAi) || !missingReviews} onClick={triggerBackfill}>
            <Sparkles size={14} /> {busyAi === 'astra' ? '排队中…' : missingReviews ? '补齐 Astra 评价' : '已全部评价'}
          </button>
          <button type="button" className="studio-chip-btn" disabled={!overview?.ai?.configured || Boolean(busyAi)} onClick={triggerTimelineRefresh}>
            <RefreshCw size={14} /> {busyAi === 'timeline' ? '触发中…' : '重算年度洞察'}
          </button>
        </div></>}
      </div>

      {/* Visualizations */}
      <div className="analytics-visual-grid">
        <AdminTrendChart rows={analytics.requestTrend || []} />
        <AdminBarChart title="省份访问排行" rows={(analytics.provinceStats || []).slice(0, 8)} labelKey="province" valueKey="count" />
        <ContentCompositionChart
          rows={[
            { label: '文章', value: analytics.articleCount, tone: 'primary' },
            { label: '照片', value: analytics.photoCount, tone: 'info' },
            { label: '留言', value: analytics.messageCount, tone: 'danger' },
          ]}
        />
      </div>

      {/* Tables with Chinese Headers & Live Filter */}
      <div className="admin-columns studio-analytics-tables">
        <StudioDataTable
          title={`最近访问（${filteredVisits.length}/${(analytics.recentVisits || []).length}）`}
          rows={filteredVisits}
          columns={['ip', 'country', 'province', 'path', 'createdAt']}
          emptyText="没有匹配的访问记录。"
          extra={
            <input
              value={visitQuery}
              onChange={(e) => setVisitQuery(e.target.value)}
              placeholder="筛选 IP / 省份 / 路径…"
              style={{ minHeight: 30, padding: '2px 10px', fontSize: 12, width: 190 }}
            />
          }
        />
        <StudioDataTable
          title="热门访问路径 Top 8"
          rows={analytics.topPaths || []}
          columns={['path', 'count']}
          emptyText="暂无路径统计。"
        />
      </div>
    </AdminSection>
  );
}

/* ── 02. Articles Editorial Workbench ── */

export function ArticlesWorkbench({
  aiConfigured,
  initialIntent,
  onClearIntent,
  onChanged,
  notify,
  AdminSection,
  AdminToolbar,
  AdminModal,
  IconButton,
}) {
  const empty = {
    title: '',
    subtitle: '',
    slug: '',
    coverUrl: '',
    categoryId: '',
    excerpt: '',
    content: '',
    recommended: false,
    status: 'draft',
    visibility: 'private',
    year: '',
  };

  const [articles, setArticles] = useState([]);
  const hasJobs = articles.some(item => item.reviewing);
  const reviewCallbacks = useRef(null);
  reviewCallbacks.current = { onChanged, notify };
  const requested = useRef(new Map());
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [onlyRecommended, setOnlyRecommended] = useState(false);

  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState('');
  const [modalMode, setModalMode] = useState('');
  const [editorView, setEditorView] = useState('write');
  const [panel, setPanel] = useState('write');
  const [closing, setClosing] = useState(false);
  const [failedClose, setFailedClose] = useState(false);
  const formRef = useRef(null);
  const draftRef = useRef(null);
  const inlineFile = useRef(null);
  const coverFile = useRef(null);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const textareaRef = useRef(null);
  const busy = saving || uploadingInline || uploadingCover || closing;
  const published = form.status === 'published';
  const publicArticle = published && form.visibility === 'public';
  const visibilityLabel = publicArticle ? '公开发布' : published ? '仅自己可见' : '草稿 · 仅自己可见';

  useEffect(() => {
    if (!modalMode) return;
    const wide = window.matchMedia('(min-width: 1200px)');
    const onChange = () => {
      if (!wide.matches) setEditorView(current => current === 'split' ? 'write' : current);
    };
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, [modalMode]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [artRes, catRes] = await Promise.all([
        studioApi('/admin/articles'),
        studioApi('/admin/categories'),
      ]);
      setArticles(artRes.articles || []);
      setCategories(catRes.categories || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!hasJobs) return;
    const controller = new AbortController();
    let timer;
    let errors = 0;
    async function refresh() {
      if (!document.hidden) {
        try {
          const result = await studioApi('/admin/articles?fields=reviews', { signal: controller.signal });
          if (controller.signal.aborted) return;
          errors = 0;
          const latest = new Map(result.articles.map(item => [item.id, item]));
          let finished = false;
          for (const [id, before] of requested.current) {
            const state = latest.get(id);
            if (state?.reviewing) continue;
            requested.current.delete(id);
            finished = true;
            const changed = state?.status === 'ready' && state.updatedAt !== before;
            reviewCallbacks.current.notify(changed ? '新评价已发布' : state?.status === 'ready'
              ? '未能生成新评价，已保留原评价' : '暂未生成评价，请检查文章状态或稍后重试', changed ? 'success' : 'info');
          }
          setArticles(current => current.map(article => {
            const state = latest.get(article.id);
            if (!state) return article.reviewing ? { ...article, reviewing: false } : article;
            const astraReview = state.status ? { ...article.astraReview, status: state.status, updatedAt: state.updatedAt } : null;
            return { ...article, reviewing: state.reviewing, astraReview };
          }));
          if (finished || !result.articles.some(item => item.reviewing)) reviewCallbacks.current.onChanged?.();
        } catch {
          if (controller.signal.aborted) return;
          errors += 1;
          if (errors === 3) reviewCallbacks.current.notify('暂时无法更新评价状态，将自动重试', 'info');
        }
      }
      timer = setTimeout(refresh, Math.min(30000, 5000 * (errors + 1)));
    }
    timer = setTimeout(refresh, 5000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [hasJobs]);

  useEffect(() => {
    if (!initialIntent) return;
    if (initialIntent.statusFilter) setStatusFilter(initialIntent.statusFilter);
    if (initialIntent.categoryFilter) setCategoryFilter(initialIntent.categoryFilter);
    if (initialIntent.openCreate) {
      openCreate();
    }
    onClearIntent?.();
  }, [initialIntent, onClearIntent]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (visibilityFilter !== 'all' && (a.visibility || 'public') !== visibilityFilter) return false;
      if (categoryFilter !== 'all' && (a.categoryId || '') !== categoryFilter) return false;
      if (onlyRecommended && !a.recommended) return false;
      if (q && !`${a.title} ${a.subtitle || ''} ${a.slug || ''} ${a.categoryName || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [articles, search, statusFilter, visibilityFilter, categoryFilter, onlyRecommended]);

  async function requestClose() {
    if (busy) return;
    setClosing(true);
    try {
      await draftRef.current?.flush();
      closeModal();
    } catch {
      setFailedClose(true);
      setSaveError('工作副本未能保存。请检查网络后重试，或继续编辑。');
    } finally {
      setClosing(false);
    }
  }

  function closeModal() {
    setFailedClose(false);
    setModalMode('');
    setEditingId('');
    setSaveError('');
    setForm(empty);
    window.requestAnimationFrame(() => {
      if (document.activeElement === document.body) document.getElementById('article-create')?.focus({ preventScroll: true });
    });
  }

  function resetView() {
    setPanel('write');
    setEditorView(window.matchMedia('(min-width: 1200px)').matches ? 'split' : 'write');
  }

  function openCreate() {
    resetView();
    setForm(empty);
    setEditingId('');
    setSaveError('');
    setModalMode('create');
  }

  function openEdit(article) {
    resetView();
    setForm({
      ...empty,
      ...article,
      categoryId: article.categoryId || '',
      visibility: article.visibility || 'public',
      year: article.year || '',
    });
    setEditingId(article.id);
    setSaveError('');
    setModalMode('edit');
  }

  function focusField(name, fieldPanel) {
    setPanel(fieldPanel);
    if (name === 'content' && editorView === 'preview') setEditorView('write');
    window.requestAnimationFrame(() => formRef.current?.elements.namedItem(name)?.focus());
  }

  async function doSave(event) {
    event.preventDefault();
    if (busy) return;
    if (!form.title.trim()) {
      setSaveError('请填写文章标题。');
      focusField('title', 'write');
      return;
    }
    if (published && !form.content.trim()) {
      setSaveError('请先填写正文，也可以先保存草稿。');
      focusField('content', 'write');
      return;
    }
    if (form.year && (!Number.isInteger(Number(form.year)) || form.year < 1900 || form.year > 2099)) {
      setSaveError('归档年份须在 1900 到 2099 年之间。');
      focusField('year', 'settings');
      return;
    }
    setSaving(true);
    setSaveError('');
    setFailedClose(false);
    try {
      await studioApi(editingId ? `/admin/articles/${editingId}` : '/admin/articles', {
        method: editingId ? 'PUT' : 'POST',
        body: { ...form, title: form.title.trim() },
      });
    } catch (error) {
      if (/slug already exists|链接已存在/i.test(error.message)) {
        setSaveError('文章链接已被占用，请在发布设置中更换链接。');
        focusField('slug', 'settings');
      } else {
        setSaveError(error.message);
      }
      setSaving(false);
      return;
    }
    // The article is already durable. A cleanup failure must not present a
    // second create action, which would create a duplicate.
    try {
      await discardWorkingCopy(`article-${editingId || 'new'}`);
      notify(publicArticle ? '文章已公开发布' : published ? '已保存，仅自己可见' : '草稿已保存', 'success');
    } catch {
      notify('文章已保存，但旧工作副本未清除。', 'info');
    }
    setSaving(false);
    closeModal();
    await loadData();
    onChanged?.();
  }

  useEffect(() => {
    if (!modalMode) return;
    const onKey = event => {
      if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        if (!event.repeat) formRef.current?.requestSubmit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalMode]);

  async function handleQuickToggle(article, patch, successText) {
    const next = { ...article, ...patch };
    if (next.visibility === 'public' && next.status === 'published' && !next.content?.trim()) {
      notify('正文为空，请先编辑文章再公开发布。', 'error');
      return;
    }
    try {
      await studioApi(`/admin/articles/${article.id}/quick`, {
        method: 'PATCH',
        body: patch,
      });
      notify(successText, 'success');
      await loadData();
      onChanged?.();
    } catch (e) {
      notify(e.message, 'error');
    }
  }

  async function handleRegenerateAi(article) {
    if (article.reviewing) return;
    if (article.astraReview?.status === 'ready' && !window.confirm('重写成功后将替换当前的 Astra 评价，原有智者评注不受影响。继续吗？')) return;
    function setBusy(value) {
      setArticles(current => current.map(item => item.id === article.id ? { ...item, reviewing: value } : item));
    }
    setBusy(true);
    try {
      const result = await studioApi(`/admin/articles/${article.id}/astra-review`, { method: 'POST' });
      requested.current.set(article.id, article.astraReview?.updatedAt);
      notify(result.queued ? `《${article.title}》已加入 Astra 评价队列` : '这篇文章已在评价队列中', 'info');
    } catch (e) {
      setBusy(false);
      notify(e.message, 'error');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await studioApi(`/admin/articles/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`已删除文章《${deleteTarget.title}》`, 'info');
      setDeleteTarget(null);
      await loadData();
      onChanged?.();
    } catch (e) {
      notify(e.message, 'error');
    }
  }

  async function handleUploadCover(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadImageFile(file);
      setForm((cur) => ({ ...cur, coverUrl: url }));
      notify('封面图片上传成功', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  }

  function insertMarkdown(before, after = '', placeholder = '') {
    const el = textareaRef.current;
    if (!el) {
      setForm(cur => ({ ...cur, content: `${cur.content || ''}\n${before}${placeholder}${after}` }));
      return;
    }
    // An image upload may finish after the author has typed more text.
    const value = el.value;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    setForm((cur) => ({ ...cur, content: next }));
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + before.length;
      if (start === end && placeholder) el.setSelectionRange(pos, pos + placeholder.length);
      else el.setSelectionRange(pos + selected.length + after.length, pos + selected.length + after.length);
    });
  }

  async function handleInlineImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInline(true);
    try {
      const url = await uploadImageFile(file);
      const alt = titleFromFile(file.name).replace(/[\[\]]/g, '');
      insertMarkdown(`![${alt}](${url})`);
      notify('正文图片已上传并插入光标处', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploadingInline(false);
      e.target.value = '';
    }
  }

  const previewHtml = useMemo(() => {
    if (editorView === 'write' || !modalMode) return '';
    return DOMPurify.sanitize(marked.parse(String(form.content || '')));
  }, [editorView, form.content, modalMode]);

  const charCount = String(form.content || '').replace(/\s+/g, '').length;
  const readMinutes = Math.ceil(charCount / 450);

  if (loading && !articles.length) return <div className="state-view"><div className="loader" /><p>正在加载文章列表</p></div>;
  if (error) return <div className="state-view error"><p>{error}</p></div>;

  const hasFilter = search || statusFilter !== 'all' || visibilityFilter !== 'all' || categoryFilter !== 'all' || onlyRecommended;

  return (
    <AdminSection title="文章管理" subtitle="管理文章与草稿。访客只能看到已发布且公开的文章。">
      <AdminToolbar meta={`显示 ${filtered.length} / ${articles.length} 篇文章`}>
        <IconButton id="article-create" icon={Plus} onClick={openCreate}>新增文章</IconButton>
      </AdminToolbar>

      {/* Search & Multi-filter Bar */}
      <div className="studio-filter-bar studio-article-filters">
        <div className="studio-search-box">
          <Search size={15} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            type="search" aria-label="搜索后台文章" placeholder="搜索标题、链接或分类…"
          />
        </div>
        <select aria-label="按发布状态筛选" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">全部状态</option>
          <option value="published">已发布</option>
          <option value="draft">草稿</option>
        </select>
        <select aria-label="按可见范围筛选" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value)}>
          <option value="all">全部可见性</option>
          <option value="public">公开</option>
          <option value="private">仅自己</option>
        </select>
        <select aria-label="按分类筛选" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="all">全部分类</option>
          <option value="">未分类</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button
          type="button"
          className={`studio-chip-btn ${onlyRecommended ? 'is-primary' : ''}`}
          aria-pressed={onlyRecommended}
          onClick={() => setOnlyRecommended((v) => !v)}
        >
          <Star size={13} /> 仅看推荐
        </button>
        {hasFilter ? (
          <button
            type="button"
            className="studio-chip-btn"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              setVisibilityFilter('all');
              setCategoryFilter('all');
              setOnlyRecommended(false);
            }}
          >
            <RotateCcw size={13} /> 重置
          </button>
        ) : null}
      </div>

      {/* Article Rows */}
      <div className="admin-list list-first">
        {filtered.map((article) => {
          const isPub = article.status === 'published';
          const isPublicVis = article.visibility !== 'private';
          const words = String(article.content || '').replace(/\s+/g, '').length;
          return (
            <div className="admin-row studio-article-row" key={article.id}>
              <div className="studio-article-thumb">
                {article.coverUrl ? (
                  <img src={article.coverUrl} alt={article.title} loading="lazy" />
                ) : (
                  <span>{article.year || 'DOC'}</span>
                )}
              </div>
              <div className="studio-article-meta">
                <div className="studio-article-title-line">
                  <strong>{article.title}</strong>
                  {article.year ? <span className="studio-badge">{article.year}</span> : null}
                </div>
                {article.subtitle ? <div className="studio-article-sub">{article.subtitle}</div> : null}
                <div className="studio-article-badges">
                  <span className="studio-badge">{article.categoryName || '未分类'}</span>
                  <span className={`studio-badge ${isPub ? 'is-pub' : 'is-draft'}`}>{isPub ? '已发布' : '草稿'}</span>
                  <span className={`studio-badge ${isPublicVis ? 'is-pub' : 'is-private'}`}>
                    {isPublicVis ? <Globe size={11} /> : <Lock size={11} />}
                    {isPublicVis ? '公开' : '仅自己'}
                  </span>
                  {article.recommended ? <span className="studio-badge is-rec"><Star size={11} /> 推荐</span> : null}
                  <span className="studio-badge">{words.toLocaleString()} 字 · {article.viewCount || 0} 阅读</span>
                  {isPub && isPublicVis && words > 0 && (aiConfigured || article.astraReview) && (
                    <span className={`studio-badge ${article.astraReview?.status === 'ready' ? 'is-pub' : 'is-draft'}`}>
                      {article.reviewing ? 'Astra 正在撰写评价…' : article.astraReview?.status === 'ready'
                        ? <a href={`${BASE_PATH}/article/${encodeURIComponent(article.slug || article.id)}#astra`}
                          target="_blank" rel="noreferrer" title="打开文末评价">查看 Astra 评价 ↗</a>
                        : article.astraReview?.status === 'failed' ? '评价生成失败' : '待评价'}
                    </span>
                  )}
                </div>
              </div>
              <div className="studio-row-actions">
                {isPub && isPublicVis ? (
                  <a
                    className="studio-icon-btn"
                    href={`${BASE_PATH}/article/${encodeURIComponent(article.slug || article.id)}`}
                    target="_blank"
                    rel="noreferrer"
                    title="在新标签页预览前台页面"
                  >
                    <ArrowUpRight size={14} />
                  </a>
                ) : null}
                <button
                  type="button"
                  className={`studio-icon-btn ${article.recommended ? 'is-active' : ''}`}
                  title={article.recommended ? '取消推荐' : '设为精选推荐'}
                  onClick={() =>
                    handleQuickToggle(
                      article,
                      { recommended: !article.recommended },
                      article.recommended ? '已取消推荐' : '已设为首页精选推荐'
                    )
                  }
                >
                  <Star size={14} />
                </button>
                <button
                  type="button"
                  className={`studio-icon-btn studio-status-btn ${isPub ? 'is-teal' : ''}`}
                  aria-label={isPub ? '转为草稿' : isPublicVis ? '公开发布文章' : '发布为私密文章'}
                  title={isPub ? '转为草稿' : isPublicVis ? '公开发布文章' : '发布为私密文章'}
                  onClick={() =>
                    handleQuickToggle(
                      article,
                      { status: isPub ? 'draft' : 'published' },
                      isPub ? '已转为草稿' : isPublicVis ? '文章已公开发布' : '已发布，仅自己可见'
                    )
                  }
                >
                  {isPub ? '转草稿' : '发布'}
                </button>
                <button
                  type="button"
                  className={`studio-icon-btn ${isPublicVis ? '' : 'is-active'}`}
                  title={isPublicVis ? '设为仅自己可见' : '设为公开可见'}
                  onClick={() =>
                    handleQuickToggle(
                      article,
                      { visibility: isPublicVis ? 'private' : 'public' },
                      isPublicVis ? '已设为仅自己可见' : '已设为公开可见'
                    )
                  }
                >
                  {isPublicVis ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                {isPub && isPublicVis && words > 0 && aiConfigured ? (
                  <button
                    type="button"
                    className="studio-icon-btn"
                    disabled={article.reviewing}
                    title={article.reviewing ? 'Astra 正在撰写评价' : '生成 Astra 评价'}
                    aria-label={`为《${article.title}》生成 Astra 评价`}
                    onClick={() => handleRegenerateAi(article)}
                  >
                    {article.reviewing ? <RefreshCw size={14} /> : <Wand2 size={14} />}
                  </button>
                ) : null}
                <button type="button" className="studio-icon-btn" aria-label="编辑文章" title="编辑文章" onClick={() => openEdit(article)}>
                  <Edit3 size={14} />
                </button>
                <button type="button" className="studio-icon-btn is-danger" aria-label="删除文章" title="删除文章" onClick={() => setDeleteTarget(article)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 ? (
          <div className="empty-state">{hasFilter ? '没有符合筛选条件的文章。' : '还没有文章，点击右上角新增。'}</div>
        ) : null}
      </div>

      <AdminModal
        open={Boolean(modalMode)}
        title={editingId ? '编辑文章' : '新增文章'}
        size="xl article-composer"
        onClose={requestClose}
        busy={busy}
      >
        <form className="admin-form admin-modal-form composer-form" ref={formRef} onSubmit={doSave}
          noValidate aria-busy={busy} onChange={() => { setSaveError(''); setFailedClose(false); }}>
          <div className="composer-switch" role="group" aria-label="文章编辑区域">
            <button type="button" onClick={() => { setPanel('write'); setEditorView('write'); }}
              aria-pressed={panel === 'write' && editorView !== 'preview'} aria-controls="composer-writing">
              <Edit3 size={15} /> 写作
            </button>
            <button type="button" onClick={() => { setPanel('write'); setEditorView('preview'); }}
              aria-pressed={panel === 'write' && editorView === 'preview'} aria-controls="composer-writing">
              <Eye size={15} /> 预览
            </button>
            <button type="button" onClick={() => setPanel('settings')} aria-pressed={panel === 'settings'} aria-controls="composer-settings">
              <Settings size={15} /> 发布设置
            </button>
          </div>
          <div className="composer-workspace" data-panel={panel} inert={saving || closing}>
            <div className="composer-writing" id="composer-writing">
              <DraftKeeper key={editingId || 'new'} ref={draftRef} draftKey={`article-${editingId || 'new'}`}
                form={form} onRestore={draft => setForm({ ...empty, ...draft })} />
              <input className="composer-title" name="title" aria-label="文章标题" placeholder="输入文章标题" required
                value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} />
                <div className="studio-md-shell">
                  <div className="studio-md-bar">
                    <div className="studio-md-tools" role="group" aria-label="正文格式" hidden={editorView === 'preview'}>
                      <button type="button" onClick={() => insertMarkdown('\n## ', '', '二级标题')}>H2</button>
                      <button type="button" onClick={() => insertMarkdown('\n### ', '', '三级标题')}>H3</button>
                      <button type="button" onClick={() => insertMarkdown('**', '**', '加粗文字')}>加粗</button>
                      <button type="button" onClick={() => insertMarkdown('*', '*', '斜体')}>斜体</button>
                      <button type="button" onClick={() => insertMarkdown('\n> ', '', '引用内容')}>引用</button>
                      <button type="button" onClick={() => insertMarkdown('\n- ', '', '列表项')}>列表</button>
                      <button type="button" onClick={() => insertMarkdown('\n```\n', '\n```\n', '代码片段')}>代码</button>
                      <button type="button" onClick={() => insertMarkdown('[', '](https://)', '链接文字')}>链接</button>
                      <button type="button" disabled={uploadingInline} onClick={() => inlineFile.current?.click()}>
                        <ImagePlus size={15} /> {uploadingInline ? '上传中…' : '插图'}
                      </button>
                      <input type="file" ref={inlineFile} accept="image/*" aria-label="插入正文图片" hidden onChange={handleInlineImage} />
                    </div>
                    <div className="studio-md-modes" role="group" aria-label="编辑器视图模式">
                      <button type="button" aria-pressed={editorView === 'write'} className={editorView === 'write' ? 'active' : ''} onClick={() => setEditorView('write')}>
                        写作
                      </button>
                      <button type="button" aria-pressed={editorView === 'split'} className={editorView === 'split' ? 'active' : ''} onClick={() => setEditorView('split')}>
                        <Columns2 size={12} /> 双栏
                      </button>
                      <button type="button" aria-pressed={editorView === 'preview'} className={editorView === 'preview' ? 'active' : ''} onClick={() => setEditorView('preview')}>
                        <Eye size={12} /> 预览
                      </button>
                    </div>
                  </div>
                  <div className={`studio-md-panes ${editorView === 'split' ? 'is-split' : ''}`}>
                    {editorView !== 'preview' ? (
                      <textarea
                        ref={textareaRef}
                        name="content"
                        aria-label="文章正文"
                        placeholder="从这里开始写作，支持 Markdown 排版…"
                        spellCheck={false}
                        className="markdown-editor"
                        value={form.content}
                        onChange={(e) => setForm({ ...form, content: e.target.value })}
                      />
                    ) : null}
                    {editorView !== 'write' ? (
                      <div
                        className="studio-md-preview markdown" aria-label="正文预览" tabIndex={0}
                        dangerouslySetInnerHTML={{ __html: previewHtml || '<p style="color:var(--studio-subtle)">正文预览将实时显示在这里…</p>' }}
                      />
                    ) : null}
                  </div>
                  <div className="studio-md-foot">
                    <span>{charCount.toLocaleString()} 字 · {readMinutes ? `约 ${readMinutes} 分钟阅读` : 'Markdown'}</span>
                    <span>Ctrl / ⌘ + S 保存</span>
                  </div>
                </div>
            </div>
            <div className="composer-settings" id="composer-settings">
              <h3><Settings size={16} /> 发布设置</h3>
              <div className="composer-options">
                <label>发布状态
                  <select value={form.status} onChange={event => setForm({ ...form, status: event.target.value })}>
                    <option value="draft">草稿</option>
                    <option value="published">已发布</option>
                  </select>
                </label>
                <ArticleOptions form={form} setForm={setForm} />
                <label>所属分类
                  <select value={form.categoryId} onChange={event => setForm({ ...form, categoryId: event.target.value })}>
                    <option value="">未分类</option>
                    {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
              </div>
              <label className="composer-recommend">
                <input type="checkbox" checked={Boolean(form.recommended)}
                  onChange={event => setForm({ ...form, recommended: event.target.checked })} />
                首页推荐
                {!publicArticle && <small>公开发布后生效</small>}
              </label>
              <label>副标题
                <input value={form.subtitle} placeholder="可选，展示在标题下方"
                  onChange={event => setForm({ ...form, subtitle: event.target.value })} />
              </label>
              <label>文章摘要
                <textarea rows={2} value={form.excerpt} placeholder="可选，简短介绍文章内容"
                  onChange={event => setForm({ ...form, excerpt: event.target.value })} />
              </label>
              <div className="composer-field">
                <label htmlFor="article-cover">封面图片</label>
                <div className="studio-field-inline">
                  <input id="article-cover" value={form.coverUrl} placeholder="粘贴图片链接" disabled={uploadingCover}
                    onChange={event => setForm({ ...form, coverUrl: event.target.value })} />
                  <button type="button" className="studio-chip-btn" disabled={uploadingCover} onClick={() => coverFile.current?.click()}>
                    <Upload size={15} />{uploadingCover ? '上传中…' : '上传'}
                  </button>
                  <input type="file" hidden ref={coverFile} accept="image/*" onChange={handleUploadCover} aria-label="上传封面" />
                </div>
                {form.coverUrl && (
                  <div className="studio-cover-preview">
                    <img src={form.coverUrl} alt="封面预览" />
                    <button type="button" className="studio-chip-btn" disabled={uploadingCover} onClick={() => setForm({ ...form, coverUrl: '' })}>
                      清除封面
                    </button>
                  </div>
                )}
              </div>
              <div className="composer-field">
                <div className="composer-slug-label">
                  <label htmlFor="article-slug">文章链接</label>
                  <button type="button" disabled={!form.title.trim()} onClick={() => setForm({ ...form, slug: suggestSlug(form.title) })}>根据标题生成</button>
                </div>
                <input id="article-slug" name="slug" value={form.slug} placeholder="留空自动生成，如 my-2026-review"
                  onChange={event => setForm({ ...form, slug: event.target.value })} />
              </div>
              <RevisionHistory articleId={editingId} onRestore={revision => {
                setForm({ ...empty, ...revision });
                setPanel('write');
                notify('历史版本已载入编辑器，保存后生效。', 'info');
              }} />
            </div>
          </div>
          <div className="composer-footer">
            {saveError && <div role="alert" className="studio-error-banner">
              {saveError}
              {failedClose && <button type="button" onClick={closeModal}>放弃未保存的修改并关闭</button>}
            </div>}
            <div className="modal-actions">
              <span className={`composer-visibility${publicArticle ? ' is-public' : ''}`} role="status">
                {publicArticle ? <Globe size={15} /> : <Lock size={15} />}{visibilityLabel}
              </span>
              <button className="admin-secondary-button" type="button" onClick={requestClose} disabled={busy}>
                {closing ? '关闭中…' : '关闭'}
              </button>
              <IconButton icon={Save} type="submit" disabled={busy} aria-keyshortcuts="Control+S Meta+S">
                {saving ? '正在保存…' : !published ? '保存草稿' : publicArticle ? '公开发布' : '保存文章'}
              </IconButton>
            </div>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="确认删除文章"
        message={`确定要永久删除文章《${deleteTarget?.title || ''}》及其关联评论吗？此操作无法撤销，建议删除前先在数据备份页导出快照。`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminSection>
  );
}

/* ── 03. Categories Studio ── */

export function CategoriesStudio({ onJumpTab, onChanged, notify, AdminSection, AdminToolbar, AdminModal, IconButton }) {
  const empty = { name: '', slug: '', description: '' };
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState('');
  const [modalMode, setModalMode] = useState('');
  const [saveError, setSaveError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studioApi('/admin/categories');
      setCategories(res.categories || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function closeModal() {
    setModalMode('');
    setEditingId('');
    setSaveError('');
    setForm(empty);
  }

  async function save(e) {
    e.preventDefault();
    setSaveError('');
    try {
      await studioApi(editingId ? `/admin/categories/${editingId}` : '/admin/categories', {
        method: editingId ? 'PUT' : 'POST',
        body: form,
      });
      notify(editingId ? '分类已更新' : '新分类已创建', 'success');
      closeModal();
      await loadData();
      onChanged?.();
    } catch (err) {
      setSaveError(err.message);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await studioApi(`/admin/categories/${deleteTarget.id}`, { method: 'DELETE' });
      notify(`已删除分类「${deleteTarget.name}」`, 'info');
      setDeleteTarget(null);
      await loadData();
      onChanged?.();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  if (loading && !categories.length) return <div className="state-view"><div className="loader" /><p>正在加载分类列表</p></div>;
  if (error) return <div className="state-view error"><p>{error}</p></div>;

  return (
    <AdminSection title="分类管理" subtitle="展示全部分类及其下属文章数量；可一键跳转查看对应分类下的文章。">
      <AdminToolbar meta={`${categories.length} 个分类`}>
        <IconButton icon={Plus} onClick={() => { setForm(empty); setEditingId(''); setSaveError(''); setModalMode('create'); }}>
          新增分类
        </IconButton>
      </AdminToolbar>

      <div className="admin-list list-first">
        {categories.map((category) => (
          <div className="admin-row" key={category.id}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong>{category.name}</strong>
                <span className="studio-badge">{category.articleCount ?? 0} 篇文章</span>
                <span className="studio-badge">/{category.slug}</span>
              </div>
              <span style={{ display: 'block', marginTop: 4 }}>{category.description || '暂无分类描述'}</span>
            </div>
            <div className="studio-row-actions">
              <button
                type="button"
                className="studio-icon-btn"
                title="查看此分类下的文章"
                onClick={() => onJumpTab('articles', { categoryFilter: category.id })}
              >
                <FileText size={14} /> 查看文章
              </button>
              <button
                type="button"
                className="studio-icon-btn"
                aria-label="编辑分类"
                onClick={() => {
                  setForm({ name: category.name || '', slug: category.slug || '', description: category.description || '' });
                  setEditingId(category.id);
                  setSaveError('');
                  setModalMode('edit');
                }}
              >
                <Edit3 size={14} />
              </button>
              <button
                type="button"
                className="studio-icon-btn is-danger"
                aria-label="删除分类"
                onClick={() => setDeleteTarget(category)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {categories.length === 0 ? <div className="empty-state">还没有分类，点击右上角新增。</div> : null}
      </div>

      <AdminModal open={Boolean(modalMode)} title={editingId ? '编辑分类' : '新增分类'} subtitle="填写分类名称、Slug 和简短说明。" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={save}>
          {saveError ? <div role="alert" className="studio-error-banner">{saveError}</div> : null}
          <div className="studio-field">
            <span>分类名称 *</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="例如：年度总结、生活随笔" required />
          </div>
          <div className="studio-field">
            <span>
              Slug 标识
              <button
                type="button"
                style={{ background: 'transparent', border: 0, color: 'var(--studio-accent)', cursor: 'pointer', fontSize: 11.5, fontWeight: 700 }}
                onClick={() => setForm((cur) => ({ ...cur, slug: suggestSlug(cur.name) }))}
              >
                从名称生成
              </button>
            </span>
            <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="留空自动生成" />
          </div>
          <div className="studio-field">
            <span>分类描述</span>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="简短介绍这个主题收录的内容" />
          </div>
          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save}>{editingId ? '保存分类' : '新增分类'}</IconButton>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="确认删除分类"
        message={`确定删除分类「${deleteTarget?.name || ''}」吗？该分类下的文章不会丢失，将自动变为“未分类”。`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminSection>
  );
}

/* ── 04. Albums & Photos Curator ── */

export function AlbumsCurator({
  initialIntent,
  onClearIntent,
  onChanged,
  notify,
  AdminSection,
  AdminToolbar,
  AdminModal,
  IconButton,
}) {
  const emptyAlbum = { title: '', folder: '', description: '', coverUrl: '', visibility: 'private' };
  const emptyPhoto = { albumId: '', title: '', caption: '', imageUrl: '', shotAt: new Date().toISOString().slice(0, 10) };

  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // grid | list
  const [collapsed, setCollapsed] = useState({});

  const [albumForm, setAlbumForm] = useState(emptyAlbum);
  const [photoForm, setPhotoForm] = useState(emptyPhoto);
  const [editingAlbumId, setEditingAlbumId] = useState('');
  const [editingPhotoId, setEditingPhotoId] = useState('');
  const [modalMode, setModalMode] = useState('');
  const [selectedPhotoFiles, setSelectedPhotoFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'album'|'photo', item }

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await studioApi('/admin/albums');
      setAlbums(res.albums || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!initialIntent) return;
    if (initialIntent.openPhoto) {
      setPhotoForm({ ...emptyPhoto, albumId: albums[0]?.id || '' });
      setEditingPhotoId('');
      setSelectedPhotoFiles([]);
      setModalMode('photo');
    }
    onClearIntent?.();
  }, [initialIntent, onClearIntent, albums]);

  // Clean up object URLs on unmount/clear
  const clearSelectedFiles = useCallback(() => {
    setSelectedPhotoFiles((prev) => {
      prev.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl));
      return [];
    });
  }, []);

  function closeModal() {
    setModalMode('');
    setAlbumForm(emptyAlbum);
    setPhotoForm((cur) => ({ ...emptyPhoto, albumId: cur.albumId }));
    setEditingAlbumId('');
    setEditingPhotoId('');
    setUploadProgress('');
    clearSelectedFiles();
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
    setPhotoForm({ ...emptyPhoto, albumId: albumId || albums[0]?.id || '' });
    setEditingPhotoId('');
    clearSelectedFiles();
    setModalMode('photo');
  }

  function openPhotoEdit(photo) {
    setPhotoForm({ ...emptyPhoto, ...photo, albumId: photo.albumId || '' });
    setEditingPhotoId(photo.id);
    clearSelectedFiles();
    setModalMode('photo');
  }

  async function saveAlbum(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await studioApi(editingAlbumId ? `/admin/albums/${editingAlbumId}` : '/admin/albums', {
        method: editingAlbumId ? 'PUT' : 'POST',
        body: albumForm,
      });
      notify(editingAlbumId ? '相册信息已更新' : '新相册已创建', 'success');
      closeModal();
      await loadData();
      onChanged?.();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleAlbumCoverUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImageFile(file);
      setAlbumForm((cur) => ({ ...cur, coverUrl: url }));
      notify('相册封面上传成功', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  async function setAsAlbumCover(album, photo) {
    try {
      await studioApi(`/admin/albums/${album.id}`, {
        method: 'PUT',
        body: { ...album, coverUrl: photo.imageUrl },
      });
      notify(`已将「${photo.title}」设为《${album.title}》封面`, 'success');
      await loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  function choosePhotoFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setSelectedPhotoFiles((prev) => [
      ...prev,
      ...files.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
        title: titleFromFile(file.name),
        caption: '',
      })),
    ]);
    e.target.value = '';
  }

  function removeSelectedPhoto(idx) {
    setSelectedPhotoFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }

  async function savePhoto(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingPhotoId) {
        await studioApi(`/admin/photos/${editingPhotoId}`, { method: 'PUT', body: photoForm });
        notify('照片信息已保存', 'success');
      } else if (selectedPhotoFiles.length > 0) {
        let done = 0;
        setUploadProgress(`正在上传 0 / ${selectedPhotoFiles.length}…`);
        for (const item of selectedPhotoFiles) {
          const url = await uploadImageFile(item.file);
          await studioApi('/admin/photos', {
            method: 'POST',
            body: {
              albumId: photoForm.albumId,
              shotAt: photoForm.shotAt,
              imageUrl: url,
              title: item.title || titleFromFile(item.file.name),
              caption: item.caption,
            },
          });
          done += 1;
          setUploadProgress(`正在上传 ${done} / ${selectedPhotoFiles.length}…`);
        }
        notify(`已成功上传 ${done} 张照片`, 'success');
      } else {
        await studioApi('/admin/photos', { method: 'POST', body: photoForm });
        notify('照片已添加', 'success');
      }
      closeModal();
      await loadData();
      onChanged?.();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
      setUploadProgress('');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'album') {
        await studioApi(`/admin/albums/${deleteTarget.item.id}`, { method: 'DELETE' });
        notify(`已删除相册《${deleteTarget.item.title}》`, 'info');
      } else {
        await studioApi(`/admin/photos/${deleteTarget.item.id}`, { method: 'DELETE' });
        notify(`已删除照片「${deleteTarget.item.title}」`, 'info');
      }
      setDeleteTarget(null);
      await loadData();
      onChanged?.();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  const totalPhotos = albums.reduce((sum, a) => sum + (a.photos?.length || 0), 0);
  const filteredAlbums = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return albums;
    return albums
      .map((album) => {
        const albumMatch = `${album.title} ${album.folder} ${album.description || ''}`.toLowerCase().includes(q);
        const matchedPhotos = (album.photos || []).filter((p) =>
          `${p.title} ${p.caption || ''} ${p.shotAt || ''}`.toLowerCase().includes(q)
        );
        if (albumMatch) return album;
        if (matchedPhotos.length) return { ...album, photos: matchedPhotos };
        return null;
      })
      .filter(Boolean);
  }, [albums, search]);

  if (loading && !albums.length) return <div className="state-view"><div className="loader" /><p>正在加载相册列表</p></div>;
  if (error) return <div className="state-view error"><p>{error}</p></div>;

  return (
    <AdminSection title="相册管理" subtitle="支持网格/列表双视图、相册封面直传、一键设照片为封面，以及带实时预览的批量上传。">
      <AdminToolbar meta={`${albums.length} 本相册 · 共 ${totalPhotos} 张照片`}>
        <div className="studio-pill-tabs">
          <button type="button" className={viewMode === 'grid' ? 'active' : ''} onClick={() => setViewMode('grid')}>
            <LayoutGrid size={13} /> 网格
          </button>
          <button type="button" className={viewMode === 'list' ? 'active' : ''} onClick={() => setViewMode('list')}>
            <List size={13} /> 列表
          </button>
        </div>
        <IconButton icon={Folder} onClick={openAlbumCreate}>新增相册</IconButton>
        <IconButton icon={ImagePlus} onClick={() => openPhotoCreate()}>上传照片</IconButton>
      </AdminToolbar>

      <div className="studio-filter-bar">
        <div className="studio-search-box">
          <Search size={15} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索相册名、照片标题、说明或拍摄日期…" />
        </div>
      </div>

      <div className="admin-list album-list-first">
        {filteredAlbums.map((album) => {
          const isCollapsed = Boolean(collapsed[album.id]);
          const isPublicAlbum = album.visibility !== 'private';
          const cover = album.coverUrl || album.photos?.[0]?.imageUrl || '';
          return (
            <div className="album-admin" key={album.id}>
              <div className="album-admin-head">
                <div className="studio-album-head-left">
                  <button
                    type="button"
                    className="studio-icon-btn"
                    aria-label={isCollapsed ? '展开相册' : '折叠相册'}
                    onClick={() => setCollapsed((c) => ({ ...c, [album.id]: !c[album.id] }))}
                  >
                    {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                  </button>
                  <div className="studio-album-cover-thumb">
                    {cover ? <img src={cover} alt={album.title} loading="lazy" /> : <Camera size={18} />}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h3>{album.title}</h3>
                      <span className="studio-badge">{(album.photos || []).length} 张</span>
                      <span className={`studio-badge ${isPublicAlbum ? 'is-pub' : 'is-private'}`}>
                        {isPublicAlbum ? '公开' : '仅自己'}
                      </span>
                    </div>
                    <p>{album.folder} · {album.description || '暂无描述'}</p>
                  </div>
                </div>
                <div className="studio-row-actions">
                  <button type="button" className="studio-icon-btn is-teal" onClick={() => openPhotoCreate(album.id)}>
                    <ImagePlus size={14} /> 传图
                  </button>
                  <button type="button" className="studio-icon-btn" aria-label="编辑相册" onClick={() => openAlbumEdit(album)}>
                    <Edit3 size={14} />
                  </button>
                  <button type="button" className="studio-icon-btn is-danger" aria-label="删除相册" onClick={() => setDeleteTarget({ kind: 'album', item: album })}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {!isCollapsed ? (
                (album.photos || []).length === 0 ? (
                  <div className="empty-state" style={{ margin: 14 }}>这个相册还没有照片，点击右上角「传图」添加。</div>
                ) : viewMode === 'grid' ? (
                  <div className="studio-photo-grid">
                    {(album.photos || []).map((photo) => {
                      const isCover = album.coverUrl === photo.imageUrl;
                      return (
                        <article className="studio-photo-card" key={photo.id}>
                          <div className="studio-photo-card-img">
                            <img src={photo.imageUrl} alt={photo.title} loading="lazy" />
                          </div>
                          <div className="studio-photo-card-body">
                            <strong title={photo.title}>{photo.title}</strong>
                            <small>{photo.shotAt} · {photo.caption || '无说明'}</small>
                            <div className="studio-row-actions" style={{ justifyContent: 'space-between', marginTop: 4 }}>
                              <button
                                type="button"
                                className={`studio-icon-btn ${isCover ? 'is-active' : ''}`}
                                title="设为相册封面"
                                onClick={() => setAsAlbumCover(album, photo)}
                              >
                                <Star size={12} /> {isCover ? '当前封面' : '设为封面'}
                              </button>
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button type="button" className="studio-icon-btn" aria-label="编辑照片" onClick={() => openPhotoEdit(photo)}>
                                  <Edit3 size={13} />
                                </button>
                                <button type="button" className="studio-icon-btn is-danger" aria-label="删除照片" onClick={() => setDeleteTarget({ kind: 'photo', item: photo })}>
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="photo-admin-list">
                    {(album.photos || []).map((photo) => (
                      <div className="photo-admin-row" key={photo.id}>
                        <img src={photo.imageUrl} alt={photo.title} loading="lazy" />
                        <div>
                          <strong>{photo.title}</strong>
                          <span>{photo.shotAt} · {photo.caption || '暂无说明'}</span>
                        </div>
                        <div className="studio-row-actions">
                          <button type="button" className="studio-icon-btn" onClick={() => setAsAlbumCover(album, photo)}>
                            设为封面
                          </button>
                          <button type="button" className="studio-icon-btn" aria-label="编辑照片" onClick={() => openPhotoEdit(photo)}>
                            <Edit3 size={14} />
                          </button>
                          <button type="button" className="studio-icon-btn is-danger" aria-label="删除照片" onClick={() => setDeleteTarget({ kind: 'photo', item: photo })}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : null}
            </div>
          );
        })}
        {filteredAlbums.length === 0 ? <div className="empty-state">暂无匹配的相册。</div> : null}
      </div>

      {/* Album Modal */}
      <AdminModal open={modalMode === 'album'} title={editingAlbumId ? '编辑相册' : '新增相册'} subtitle="设置相册名称、可见范围与封面图。" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={saveAlbum}>
          <VisibilitySelect value={albumForm.visibility} onChange={(visibility) => setAlbumForm({ ...albumForm, visibility })} />
          <div className="studio-field">
            <span>相册名称 *</span>
            <input value={albumForm.title} onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })} placeholder="例如：2025 峨眉徒步" required />
          </div>
          <div className="studio-field">
            <span>文件夹标识</span>
            <input value={albumForm.folder} onChange={(e) => setAlbumForm({ ...albumForm, folder: e.target.value })} placeholder="留空自动生成" />
          </div>
          <div className="studio-field">
            <span>相册描述</span>
            <input value={albumForm.description} onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })} placeholder="一句话记录这本相册的故事" />
          </div>
          <div className="studio-field">
            <span>封面图片</span>
            <div className="studio-field-inline">
              <input value={albumForm.coverUrl} onChange={(e) => setAlbumForm({ ...albumForm, coverUrl: e.target.value })} placeholder="封面 URL 或直接上传" />
              <label className="file-button" style={{ flexShrink: 0 }}>
                <Upload size={15} /> 上传封面
                <input type="file" accept="image/*" onChange={handleAlbumCoverUpload} />
              </label>
            </div>
            {albumForm.coverUrl ? (
              <div className="studio-cover-preview">
                <img src={albumForm.coverUrl} alt="相册封面预览" />
                <button type="button" className="studio-chip-btn" onClick={() => setAlbumForm((c) => ({ ...c, coverUrl: '' }))}>清除封面</button>
              </div>
            ) : null}
          </div>
          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save} disabled={busy}>{busy ? '保存中…' : editingAlbumId ? '保存相册' : '新增相册'}</IconButton>
          </div>
        </form>
      </AdminModal>

      {/* Photo Batch / Edit Modal */}
      <AdminModal open={modalMode === 'photo'} title={editingPhotoId ? '编辑照片' : '上传照片'} subtitle="支持多选图片实时预览，统一归入相册和拍摄日期。" size="wide" onClose={closeModal}>
        <form className="admin-form admin-modal-form" onSubmit={savePhoto}>
          <div className="photo-batch-top">
            <select value={photoForm.albumId} onChange={(e) => setPhotoForm({ ...photoForm, albumId: e.target.value })} required>
              <option value="">选择目标相册</option>
              {albums.map((album) => <option key={album.id} value={album.id}>{album.title}</option>)}
            </select>
            <input type="date" value={photoForm.shotAt} onChange={(e) => setPhotoForm({ ...photoForm, shotAt: e.target.value })} />
            {!editingPhotoId ? (
              <label className="file-button">
                <ImagePlus size={16} /> 选择图片（可多选）
                <input type="file" accept="image/*" multiple onChange={choosePhotoFiles} />
              </label>
            ) : null}
          </div>

          {selectedPhotoFiles.length > 0 ? (
            <div className="photo-batch-list">
              {selectedPhotoFiles.map((item, idx) => (
                <div className="studio-batch-row" key={`${item.file.name}-${idx}`}>
                  <img className="studio-batch-thumb" src={item.previewUrl} alt={item.title} />
                  <span style={{ fontSize: 12, color: 'var(--studio-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.file.name}</span>
                  <input
                    value={item.title}
                    onChange={(e) => setSelectedPhotoFiles((arr) => arr.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))}
                    placeholder="照片标题"
                  />
                  <input
                    value={item.caption}
                    onChange={(e) => setSelectedPhotoFiles((arr) => arr.map((it, i) => (i === idx ? { ...it, caption: e.target.value } : it)))}
                    placeholder="照片说明（可选）"
                  />
                  <button type="button" className="studio-icon-btn is-danger" aria-label="移除此图片" onClick={() => removeSelectedPhoto(idx)}>
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="studio-field">
                <span>照片标题 *</span>
                <input value={photoForm.title} onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })} placeholder="输入照片标题" required />
              </div>
              <div className="studio-field">
                <span>照片地址 URL *</span>
                <input value={photoForm.imageUrl} onChange={(e) => setPhotoForm({ ...photoForm, imageUrl: e.target.value })} placeholder="https://... 或上传路径" required />
              </div>
              <div className="studio-field">
                <span>照片说明</span>
                <input value={photoForm.caption} onChange={(e) => setPhotoForm({ ...photoForm, caption: e.target.value })} placeholder="拍摄背景或心情" />
              </div>
            </>
          )}

          {uploadProgress ? <div className="draft-notice">{uploadProgress}</div> : null}

          <div className="modal-actions">
            <button className="admin-secondary-button" type="button" onClick={closeModal}>取消</button>
            <IconButton icon={Save} disabled={busy}>
              {busy ? '处理中…' : editingPhotoId ? '保存修改' : selectedPhotoFiles.length ? `上传并保存 (${selectedPhotoFiles.length} 张)` : '保存照片'}
            </IconButton>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === 'album' ? '确认删除相册' : '确认删除照片'}
        message={
          deleteTarget?.kind === 'album'
            ? `确定删除相册《${deleteTarget.item.title}》吗？相册内的 ${(deleteTarget.item.photos || []).length} 张照片也会一并移除。`
            : `确定删除照片「${deleteTarget?.item?.title || ''}」吗？`
        }
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminSection>
  );
}

/* ── 05. Engagement Inbox (Inline Reply, Filter, Confirm Delete) ── */

export function EngagementInbox({ initialIntent, onClearIntent, onChanged, notify, AdminSection }) {
  const [comments, setComments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all | unreplied | replied
  const [search, setSearch] = useState('');
  const [replyingKey, setReplyingKey] = useState(''); // `${kind}:${id}`
  const [replyText, setReplyText] = useState('');
  const [savingReply, setSavingReply] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, mRes] = await Promise.all([
        studioApi('/admin/comments'),
        studioApi('/admin/messages'),
      ]);
      setComments(cRes.comments || []);
      setMessages(mRes.messages || []);
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (initialIntent?.engagementFilter) {
      setFilter(initialIntent.engagementFilter);
      onClearIntent?.();
    }
  }, [initialIntent, onClearIntent]);

  function openReply(kind, row) {
    setReplyingKey(`${kind}:${row.id}`);
    setReplyText(row.reply || '');
  }

  async function submitReply(kind, id) {
    setSavingReply(true);
    try {
      await studioApi(`/admin/${kind}/${id}/reply`, {
        method: 'PUT',
        body: { reply: replyText },
      });
      notify(replyText.trim() ? '回复已发布到前台' : '回复已清空', 'success');
      setReplyingKey('');
      setReplyText('');
      await loadData();
      onChanged?.();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setSavingReply(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await studioApi(`/admin/${deleteTarget.kind}/${deleteTarget.row.id}`, { method: 'DELETE' });
      notify('已删除该条互动记录', 'info');
      setDeleteTarget(null);
      await loadData();
      onChanged?.();
    } catch (e) {
      notify(e.message, 'error');
    }
  }

  const filterRows = useCallback(
    (rows) => {
      const q = search.trim().toLowerCase();
      return rows.filter((row) => {
        const hasReply = Boolean(String(row.reply || '').trim());
        if (filter === 'unreplied' && hasReply) return false;
        if (filter === 'replied' && !hasReply) return false;
        if (q && !`${row.author} ${row.content} ${row.reply || ''} ${row.articleTitle || ''}`.toLowerCase().includes(q)) return false;
        return true;
      });
    },
    [filter, search]
  );

  const visibleComments = useMemo(() => filterRows(comments), [comments, filterRows]);
  const visibleMessages = useMemo(() => filterRows(messages), [messages, filterRows]);
  const unrepliedComments = comments.filter((c) => !String(c.reply || '').trim()).length;
  const unrepliedMessages = messages.filter((m) => !String(m.reply || '').trim()).length;

  function renderColumn(title, kind, rows) {
    return (
      <div className="engagement-list">
        <h3>{title}（{rows.length}）</h3>
        {rows.length === 0 ? (
          <div className="empty-state" style={{ margin: 14 }}>当前筛选下暂无记录。</div>
        ) : (
          rows.map((row) => {
            const key = `${kind}:${row.id}`;
            const isReplying = replyingKey === key;
            const hasReply = Boolean(String(row.reply || '').trim());
            return (
              <article className={`studio-engagement-card ${hasReply ? '' : 'is-unreplied'}`} key={row.id}>
                <div className="studio-engagement-top">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{row.author || '匿名访客'}</strong>
                    <span className={`studio-badge ${hasReply ? 'is-pub' : 'is-rec'}`}>
                      {hasReply ? '已回复' : '待回复'}
                    </span>
                  </div>
                  <time>{formatDateTime(row.createdAt)}</time>
                </div>

                {row.articleTitle ? (
                  <small style={{ color: 'var(--studio-accent)', fontWeight: 700 }}>
                    来自文章：《{row.articleTitle}》
                  </small>
                ) : null}

                <p className="studio-engagement-body">{row.content}</p>

                {hasReply && !isReplying ? (
                  <div className="studio-reply-bubble">
                    <small>馆长回复</small>
                    {row.reply}
                  </div>
                ) : null}

                {isReplying ? (
                  <div className="studio-inline-reply">
                    <textarea
                      autoFocus
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault();
                          submitReply(kind, row.id);
                        }
                      }}
                      placeholder="输入馆长回复内容（留空提交可清除旧回复，Ctrl+Enter 快捷发送）…"
                    />
                    <div className="studio-inline-reply-actions">
                      <small style={{ color: 'var(--studio-subtle)' }}>支持换行 · Ctrl + Enter 快速发送</small>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="studio-chip-btn" onClick={() => setReplyingKey('')}>
                          取消
                        </button>
                        <button
                          type="button"
                          className="studio-chip-btn is-primary"
                          disabled={savingReply}
                          onClick={() => submitReply(kind, row.id)}
                        >
                          <Send size={13} /> {savingReply ? '提交中…' : '保存回复'}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="studio-row-actions" style={{ justifyContent: 'flex-end' }}>
                    <button type="button" className="studio-icon-btn is-teal" onClick={() => openReply(kind, row)}>
                      <Reply size={13} /> {hasReply ? '修改回复' : '回复'}
                    </button>
                    <button type="button" className="studio-icon-btn is-danger" aria-label="删除记录" onClick={() => setDeleteTarget({ kind, row })}>
                      <Trash2 size={13} /> 删除
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    );
  }

  if (loading && !comments.length && !messages.length) {
    return <div className="state-view"><div className="loader" /><p>正在读取访客互动记录</p></div>;
  }

  return (
    <AdminSection title="留言与评论" subtitle="原地展开回复框，支持待回复筛选、关键词搜索与安全二次确认删除。">
      <div className="studio-filter-bar">
        <div className="studio-pill-tabs">
          <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            全部 ({comments.length + messages.length})
          </button>
          <button type="button" className={filter === 'unreplied' ? 'active' : ''} onClick={() => setFilter('unreplied')}>
            待回复 ({unrepliedComments + unrepliedMessages})
          </button>
          <button type="button" className={filter === 'replied' ? 'active' : ''} onClick={() => setFilter('replied')}>
            已回复 ({comments.length + messages.length - unrepliedComments - unrepliedMessages})
          </button>
        </div>
        <div className="studio-search-box">
          <Search size={15} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索访客昵称、正文、回复或文章标题…" />
        </div>
      </div>

      <div className="admin-columns">
        {renderColumn('文章评论', 'comments', visibleComments)}
        {renderColumn('首页留言板', 'messages', visibleMessages)}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="确认删除互动记录"
        message={`确定要永久删除来自「${deleteTarget?.row?.author || '匿名访客'}」的这条${deleteTarget?.kind === 'comments' ? '评论' : '留言'}吗？`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminSection>
  );
}

/* ── 07. Site & Museum Configurator (5 Modular Tabs) ── */

const FEATURE_SWITCHES = [
  { key: 'dailyExhibit', title: '每日随机展览', desc: '在首页展示每日按日期确定的随机文章或照片展签。' },
  { key: 'museumRadio', title: '馆内小广播', desc: '在首页大厅轮播幽默轻松的博物馆广播台词（Shift+R 彩蛋）。' },
  { key: 'aiChat', title: 'Ask Prince AI 问答', desc: '允许访客在首页向 AI 检索提问关于你的公开文章。' },
  { key: 'guestbook', title: '首页留言板', desc: '关闭后前台隐藏留言入口，且后端暂停接收新留言。' },
  { key: 'comments', title: '文章评论区', desc: '关闭后文章页隐藏评论区，且后端暂停接收新评论。' },
  { key: 'treasureGame', title: '寻宝图鉴与彩蛋入口', desc: '在顶栏与大厅展示寻宝收集进度与探索图鉴入口。' },
];

export function CuratorSettingsCenter({ overview, notify, AdminSection, IconButton }) {
  const [subTab, setSubTab] = useState('brand');
  const [settings, setSettings] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    studioApi('/admin/settings')
      .then((res) => {
        setSettings(res.settings);
        setSavedSnapshot(JSON.stringify(res.settings));
      })
      .catch((e) => notify(e.message, 'error'));
  }, [notify]);

  const isDirty = Boolean(settings && JSON.stringify(settings) !== savedSnapshot);

  async function handleSave(e) {
    e?.preventDefault?.();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await studioApi('/admin/settings', { method: 'PUT', body: settings });
      setSettings(res.settings);
      setSavedSnapshot(JSON.stringify(res.settings));
      notify('站点与展馆配置已保存并实时生效', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function resetUnsaved() {
    if (!savedSnapshot) return;
    setSettings(JSON.parse(savedSnapshot));
    notify('已放弃未保存修改', 'info');
  }

  async function uploadAboutAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadImageFile(file);
      setSettings((s) => ({ ...s, about: { ...s.about, avatarUrl: url } }));
      notify('馆主头像上传成功，别忘了点击保存配置', 'success');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  }

  if (!settings) return <div className="state-view"><div className="loader" /><p>正在加载站点配置</p></div>;

  const updateList = (key, updater) => setSettings((s) => ({ ...s, [key]: updater(s[key] || []) }));
  const moveItem = (arr, from, to) => {
    if (to < 0 || to >= arr.length) return arr;
    const copy = [...arr];
    const [picked] = copy.splice(from, 1);
    copy.splice(to, 0, picked);
    return copy;
  };

  return (
    <AdminSection title="站点与展馆配置" subtitle="无需改代码，在此一站式管理首页文案、顶部公告、互动模块开关、广播台词、关于我档案与 AI 欢迎语。">
      <div className="studio-settings-tabs" role="tablist">
        <button type="button" className={subTab === 'brand' ? 'active' : ''} onClick={() => setSubTab('brand')}>
          <Settings size={15} /> 品牌与首页
        </button>
        <button type="button" className={subTab === 'features' ? 'active' : ''} onClick={() => setSubTab('features')}>
          <Sliders size={15} /> 展馆与开关
        </button>
        <button type="button" className={subTab === 'curations' ? 'active' : ''} onClick={() => setSubTab('curations')}>
          <Radio size={15} /> 广播与集市
        </button>
        <button type="button" className={subTab === 'about' ? 'active' : ''} onClick={() => setSubTab('about')}>
          <UserRound size={15} /> 关于我档案
        </button>
        <button type="button" className={subTab === 'ai' ? 'active' : ''} onClick={() => setSubTab('ai')}>
          <Bot size={15} /> AI 问答配置
        </button>
      </div>

      <form onSubmit={handleSave}>
        {subTab === 'brand' ? (
          <div className="studio-settings-card">
            <header>
              <h2>品牌标识与首页文案</h2>
              <p>修改后立即同步至浏览器标题、人生群岛中央大厅标题和渐隐格言板。</p>
            </header>

            <div className="studio-form-grid">
              <div className="studio-field">
                <span>站点名称</span>
                <input
                  value={settings.siteTitle || ''}
                  onChange={(e) => setSettings({ ...settings, siteTitle: e.target.value })}
                  placeholder="PrinceVlog"
                />
              </div>
              <div className="studio-field">
                <span>馆主署名</span>
                <input
                  value={settings.ownerName || ''}
                  onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })}
                  placeholder="Prince"
                />
              </div>
              <div className="studio-field is-full">
                <span>首页主标题</span>
                <input
                  value={settings.heroTitle || ''}
                  onChange={(e) => setSettings({ ...settings, heroTitle: e.target.value })}
                  placeholder="写代码，也记录生活。"
                />
              </div>
              <div className="studio-field is-full">
                <span>首页副标题 / 大厅导语</span>
                <textarea
                  rows={3}
                  value={settings.heroSubtitle || ''}
                  onChange={(e) => setSettings({ ...settings, heroSubtitle: e.target.value })}
                  placeholder="一句话介绍这座私人数字博物馆…"
                />
              </div>
            </div>

            {/* Announcement Banner */}
            <div style={{ paddingTop: 14, borderTop: '1px dashed var(--studio-border)', display: 'grid', gap: 12 }}>
              <label className="studio-toggle-card">
                <div>
                  <strong>顶部馆长公告横幅</strong>
                  <small>适合发布年度长信上线通知、临时维护提醒或重要里程碑（访客可手动关闭）。</small>
                </div>
                <span className="studio-switch">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.announcement?.enabled)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        announcement: { ...settings.announcement, enabled: e.target.checked },
                      })
                    }
                  />
                  <span />
                </span>
              </label>
              <div className="studio-form-grid">
                <div className="studio-field">
                  <span>公告内容</span>
                  <input
                    value={settings.announcement?.text || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, announcement: { ...settings.announcement, text: e.target.value } })
                    }
                    placeholder="例如：2026 年度长信已更新，欢迎前往时间灯塔翻阅！"
                  />
                </div>
                <div className="studio-field">
                  <span>跳转链接（可选）</span>
                  <input
                    value={settings.announcement?.link || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, announcement: { ...settings.announcement, link: e.target.value } })
                    }
                    placeholder="/articles 或 https://..."
                  />
                </div>
              </div>
            </div>

            {/* Mottoes Repeater */}
            <div style={{ paddingTop: 14, borderTop: '1px dashed var(--studio-border)', display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: 14 }}>首页渐隐人生格言（{(settings.mottoes || []).length} 条）</strong>
                  <small style={{ display: 'block', color: 'var(--studio-muted)', fontSize: 12 }}>无最新此刻短记时，首页右侧便签将按顺序轮播这些句子。</small>
                </div>
                <button type="button" className="studio-chip-btn" onClick={() => updateList('mottoes', (arr) => [...arr, ''])}>
                  <Plus size={14} /> 添加一句
                </button>
              </div>
              <div className="studio-repeater">
                {(settings.mottoes || []).map((line, idx) => (
                  <div className="studio-repeater-row" key={idx}>
                    <input
                      value={line}
                      onChange={(e) =>
                        updateList('mottoes', (arr) => arr.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder="输入一句格言…"
                    />
                    <button type="button" className="studio-icon-btn" title="上移" onClick={() => updateList('mottoes', (arr) => moveItem(arr, idx, idx - 1))}>
                      <ArrowUp size={13} />
                    </button>
                    <button type="button" className="studio-icon-btn" title="下移" onClick={() => updateList('mottoes', (arr) => moveItem(arr, idx, idx + 1))}>
                      <ArrowDown size={13} />
                    </button>
                    <button type="button" className="studio-icon-btn is-danger" title="删除" onClick={() => updateList('mottoes', (arr) => arr.filter((_, i) => i !== idx))}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {subTab === 'features' ? (
          <div className="studio-settings-card">
            <header>
              <h2>展馆功能开关与默认天色</h2>
              <p>按需开关前台互动模块；留言板与评论开关同时在前后端生效。</p>
            </header>

            <div className="studio-toggle-grid">
              {FEATURE_SWITCHES.map((item) => (
                <label className="studio-toggle-card" key={item.key}>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.desc}</small>
                  </div>
                  <span className="studio-switch">
                    <input
                      type="checkbox"
                      checked={settings.features?.[item.key] !== false}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          features: { ...settings.features, [item.key]: e.target.checked },
                        })
                      }
                    />
                    <span />
                  </span>
                </label>
              ))}
            </div>

            <div className="studio-form-grid" style={{ paddingTop: 12, borderTop: '1px dashed var(--studio-border)' }}>
              <div className="studio-field">
                <span>3D 人生群岛默认天色时段</span>
                <select
                  value={settings.island?.defaultPeriod || 'auto'}
                  onChange={(e) =>
                    setSettings({ ...settings, island: { ...settings.island, defaultPeriod: e.target.value } })
                  }
                >
                  <option value="auto">跟随访客本地时间（推荐）</option>
                  <option value="morning">固定早晨（晨光海面）</option>
                  <option value="afternoon">固定下午（晴朗海岛）</option>
                  <option value="dusk">固定黄昏（日落晚霞）</option>
                  <option value="night">固定夜晚（灯塔星夜）</option>
                </select>
              </div>
              <div className="studio-field">
                <span>留言板欢迎文案</span>
                <input
                  value={settings.guestbookIntro || ''}
                  onChange={(e) => setSettings({ ...settings, guestbookIntro: e.target.value })}
                  placeholder="路过也好，常来也好，留句话再走吧。"
                />
              </div>
            </div>
          </div>
        ) : null}

        {subTab === 'curations' ? (
          <div className="studio-settings-card">
            <header>
              <h2>馆内小广播与不正经集市文案</h2>
              <p>列表留空时自动使用系统内置策展文案；添加任意条目后将优先展示你的自定义台词。</p>
            </header>

            {/* Radio Broadcasts */}
            <div style={{ display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 14 }}>馆内小广播台词（{(settings.radioBroadcasts || []).length || '使用内置 9 条'}）</strong>
                  <small style={{ display: 'block', color: 'var(--studio-muted)', fontSize: 12 }}>同步展示在首页广播条与 Shift+R 彩蛋中。</small>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {!(settings.radioBroadcasts || []).length ? (
                    <button
                      type="button"
                      className="studio-chip-btn"
                      onClick={() => setSettings({ ...settings, radioBroadcasts: [...RADIO_BROADCASTS] })}
                    >
                      载入内置台词以便修改
                    </button>
                  ) : (
                    <button type="button" className="studio-chip-btn" onClick={() => setSettings({ ...settings, radioBroadcasts: [] })}>
                      恢复内置默认
                    </button>
                  )}
                  <button type="button" className="studio-chip-btn" onClick={() => updateList('radioBroadcasts', (arr) => [...arr, ''])}>
                    <Plus size={14} /> 新增广播
                  </button>
                </div>
              </div>
              <div className="studio-repeater">
                {(settings.radioBroadcasts || []).map((line, idx) => (
                  <div className="studio-repeater-row" key={idx}>
                    <input
                      value={line}
                      onChange={(e) =>
                        updateList('radioBroadcasts', (arr) => arr.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      placeholder="例如：「叮咚——今日馆长正在更新 2026 年度长信。」"
                    />
                    <button type="button" className="studio-icon-btn is-danger" onClick={() => updateList('radioBroadcasts', (arr) => arr.filter((_, i) => i !== idx))}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Bazaar Quotes */}
            <div style={{ paddingTop: 14, borderTop: '1px dashed var(--studio-border)', display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong style={{ fontSize: 14 }}>不正经集市 · 真言扭蛋机语录（{(settings.bazaarQuotes || []).length || '使用内置 7 条'}）</strong>
                  <small style={{ display: 'block', color: 'var(--studio-muted)', fontSize: 12 }}>每条包含语录正文与出处。</small>
                </div>
                <button
                  type="button"
                  className="studio-chip-btn"
                  onClick={() => updateList('bazaarQuotes', (arr) => [...arr, { text: '', source: '' }])}
                >
                  <Plus size={14} /> 新增语录
                </button>
              </div>
              <div className="studio-repeater">
                {(settings.bazaarQuotes || []).map((item, idx) => (
                  <div className="studio-repeater-row" key={idx}>
                    <input
                      style={{ flex: 2 }}
                      value={item.text || ''}
                      onChange={(e) =>
                        updateList('bazaarQuotes', (arr) => arr.map((v, i) => (i === idx ? { ...v, text: e.target.value } : v)))
                      }
                      placeholder="语录内容"
                    />
                    <input
                      style={{ flex: 1 }}
                      value={item.source || ''}
                      onChange={(e) =>
                        updateList('bazaarQuotes', (arr) => arr.map((v, i) => (i === idx ? { ...v, source: e.target.value } : v)))
                      }
                      placeholder="出处（如《这一年--我的2025》）"
                    />
                    <button type="button" className="studio-icon-btn is-danger" onClick={() => updateList('bazaarQuotes', (arr) => arr.filter((_, i) => i !== idx))}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {subTab === 'about' ? (
          <div className="studio-settings-card">
            <header>
              <h2>关于我 · 馆主档案配置</h2>
              <p>实时渲染至「关于我 / 中央码头」页面，可自由更新头像、简介、金句、标签与社交链接。</p>
            </header>

            <div className="studio-form-grid">
              <div className="studio-field is-full">
                <span>馆主头像（留空使用内置头像）</span>
                <div className="studio-field-inline">
                  <input
                    value={settings.about?.avatarUrl || ''}
                    onChange={(e) => setSettings({ ...settings, about: { ...settings.about, avatarUrl: e.target.value } })}
                    placeholder="图片 URL 或点击上传"
                  />
                  <label className="file-button" style={{ flexShrink: 0 }}>
                    <Upload size={15} /> {uploadingAvatar ? '上传中…' : '上传头像'}
                    <input type="file" accept="image/*" onChange={uploadAboutAvatar} />
                  </label>
                </div>
                {settings.about?.avatarUrl ? (
                  <div className="studio-cover-preview">
                    <img src={settings.about.avatarUrl} alt="馆主头像预览" style={{ width: 64, height: 64, borderRadius: '50%' }} />
                    <button type="button" className="studio-chip-btn" onClick={() => setSettings({ ...settings, about: { ...settings.about, avatarUrl: '' } })}>
                      恢复内置头像
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="studio-field">
                <span>头像卡片足迹签名</span>
                <input
                  value={settings.about?.badgeText || ''}
                  onChange={(e) => setSettings({ ...settings, about: { ...settings.about, badgeText: e.target.value } })}
                />
              </div>

              <div className="studio-field">
                <span>主问候标题</span>
                <input
                  value={settings.about?.heading || ''}
                  onChange={(e) => setSettings({ ...settings, about: { ...settings.about, heading: e.target.value } })}
                />
              </div>

              <div className="studio-field is-full">
                <span>
                  个人简介段落
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 0, color: 'var(--studio-accent)', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}
                    onClick={() =>
                      setSettings({
                        ...settings,
                        about: { ...settings.about, bioParagraphs: [...(settings.about?.bioParagraphs || []), ''] },
                      })
                    }
                  >
                    + 新增一段
                  </button>
                </span>
                <div className="studio-repeater">
                  {(settings.about?.bioParagraphs || []).map((p, idx) => (
                    <div className="studio-repeater-row" key={idx} style={{ alignItems: 'flex-start' }}>
                      <textarea
                        rows={3}
                        style={{ flex: 1 }}
                        value={p}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            about: {
                              ...settings.about,
                              bioParagraphs: (settings.about?.bioParagraphs || []).map((v, i) => (i === idx ? e.target.value : v)),
                            },
                          })
                        }
                      />
                      <button
                        type="button"
                        className="studio-icon-btn is-danger"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            about: {
                              ...settings.about,
                              bioParagraphs: (settings.about?.bioParagraphs || []).filter((_, i) => i !== idx),
                            },
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="studio-field is-full">
                <span>个人金句引用</span>
                <textarea
                  rows={2}
                  value={settings.about?.quote || ''}
                  onChange={(e) => setSettings({ ...settings, about: { ...settings.about, quote: e.target.value } })}
                />
              </div>

              <div className="studio-field is-full">
                <span>关键词标签</span>
                <div className="studio-tag-chips">
                  {(settings.about?.tags || []).map((tag, idx) => (
                    <span className="studio-tag-chip" key={`${tag}-${idx}`}>
                      {tag}
                      <button
                        type="button"
                        aria-label={`移除标签 ${tag}`}
                        onClick={() =>
                          setSettings({
                            ...settings,
                            about: { ...settings.about, tags: (settings.about?.tags || []).filter((_, i) => i !== idx) },
                          })
                        }
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="studio-field-inline" style={{ marginTop: 6 }}>
                  <input
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newTag.trim()) {
                        e.preventDefault();
                        setSettings({
                          ...settings,
                          about: { ...settings.about, tags: [...(settings.about?.tags || []), newTag.trim()] },
                        });
                        setNewTag('');
                      }
                    }}
                    placeholder="输入新关键词后点击添加…"
                  />
                  <button
                    type="button"
                    className="studio-chip-btn"
                    style={{ height: 42 }}
                    onClick={() => {
                      if (!newTag.trim()) return;
                      setSettings({
                        ...settings,
                        about: { ...settings.about, tags: [...(settings.about?.tags || []), newTag.trim()] },
                      });
                      setNewTag('');
                    }}
                  >
                    <Plus size={14} /> 添加标签
                  </button>
                </div>
              </div>

              <div className="studio-field is-full">
                <span>
                  社交账号链接
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 0, color: 'var(--studio-accent)', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}
                    onClick={() =>
                      setSettings({
                        ...settings,
                        about: {
                          ...settings.about,
                          socialLinks: [...(settings.about?.socialLinks || []), { label: '', url: 'https://' }],
                        },
                      })
                    }
                  >
                    + 添加链接
                  </button>
                </span>
                <div className="studio-repeater">
                  {(settings.about?.socialLinks || []).map((link, idx) => (
                    <div className="studio-repeater-row" key={idx}>
                      <input
                        style={{ flex: 1 }}
                        value={link.label || ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            about: {
                              ...settings.about,
                              socialLinks: (settings.about?.socialLinks || []).map((v, i) => (i === idx ? { ...v, label: e.target.value } : v)),
                            },
                          })
                        }
                        placeholder="平台名（如 GitHub、小红书）"
                      />
                      <input
                        style={{ flex: 2 }}
                        value={link.url || ''}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            about: {
                              ...settings.about,
                              socialLinks: (settings.about?.socialLinks || []).map((v, i) => (i === idx ? { ...v, url: e.target.value } : v)),
                            },
                          })
                        }
                        placeholder="https://... 或 mailto:..."
                      />
                      <button
                        type="button"
                        className="studio-icon-btn is-danger"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            about: {
                              ...settings.about,
                              socialLinks: (settings.about?.socialLinks || []).filter((_, i) => i !== idx),
                            },
                          })
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {subTab === 'ai' ? (
          <div className="studio-settings-card">
            <header>
              <h2>Ask Prince AI 问答配置</h2>
              <p>自定义首页 AI 助手的开场白与快捷推荐问题；AI 密钥保存在服务端环境变量中以保障安全。</p>
            </header>

            <div className="studio-ai-panel" style={{ marginBottom: 0, boxShadow: 'none' }}>
              <div className="studio-ai-head">
                <div className="studio-ai-icon"><Bot size={20} /></div>
                <div>
                  <strong>服务端模型状态：{overview?.ai?.configured ? '已就绪' : '未配置'}</strong>
                  <small>
                    {overview?.ai?.configured
                      ? `当前模型：${overview.ai.model} · 网关：${overview.ai.apiHost}`
                      : '未检测到 APIYI_LLM_API_KEY 环境变量'}
                  </small>
                </div>
              </div>
              <div />
              <span className={`studio-badge ${overview?.ai?.configured ? 'is-pub' : 'is-private'}`}>
                {overview?.ai?.configured ? 'ONLINE' : 'OFFLINE'}
              </span>
            </div>

            <div className="studio-field">
              <span>AI 助手欢迎语</span>
              <textarea
                rows={3}
                value={settings.aiChat?.welcomeMessage || ''}
                onChange={(e) =>
                  setSettings({ ...settings, aiChat: { ...settings.aiChat, welcomeMessage: e.target.value } })
                }
              />
            </div>

            <div className="studio-field">
              <span>
                快捷推荐问题
                <button
                  type="button"
                  style={{ background: 'transparent', border: 0, color: 'var(--studio-accent)', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}
                  onClick={() =>
                    setSettings({
                      ...settings,
                      aiChat: {
                        ...settings.aiChat,
                        suggestedQuestions: [...(settings.aiChat?.suggestedQuestions || []), ''],
                      },
                    })
                  }
                >
                  + 添加问题
                </button>
              </span>
              <div className="studio-repeater">
                {(settings.aiChat?.suggestedQuestions || []).map((q, idx) => (
                  <div className="studio-repeater-row" key={idx}>
                    <input
                      value={q}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          aiChat: {
                            ...settings.aiChat,
                            suggestedQuestions: (settings.aiChat?.suggestedQuestions || []).map((v, i) => (i === idx ? e.target.value : v)),
                          },
                        })
                      }
                      placeholder="例如：Prince 这几年最大的变化是什么？"
                    />
                    <button
                      type="button"
                      className="studio-icon-btn is-danger"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          aiChat: {
                            ...settings.aiChat,
                            suggestedQuestions: (settings.aiChat?.suggestedQuestions || []).filter((_, i) => i !== idx),
                          },
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Sticky Save Bar */}
        <div className="studio-save-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className={`studio-badge ${isDirty ? 'is-rec' : 'is-pub'}`}>
              {isDirty ? '有未保存的更改' : '已与线上同步'}
            </span>
            <small style={{ color: 'var(--studio-muted)', fontSize: 12.5 }}>
              所有分组设置将统一保存并立即生效于前台。
            </small>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {isDirty ? (
              <button type="button" className="admin-secondary-button" onClick={resetUnsaved}>
                放弃修改
              </button>
            ) : null}
            <IconButton icon={Save} disabled={saving}>
              {saving ? '保存中…' : '保存全部配置'}
            </IconButton>
          </div>
        </div>
      </form>
    </AdminSection>
  );
}

/* ── 08. Data Backup & System Health Center ── */

export function SystemBackupCenter({ overview, onRefreshOverview, notify, AdminSection }) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const storage = overview?.storage || { dbSizeBytes: 0, uploadCount: 0, uploadBytes: 0, orphanUploadCount: 0 };
  const totals = overview?.totals || { revisions: 0, workingDrafts: 0 };

  async function clearDrafts() {
    setClearing(true);
    try {
      const res = await studioApi('/admin/drafts', { method: 'DELETE' });
      notify(`已清理 ${res.cleared || 0} 份自动保存的工作副本`, 'success');
      setConfirmClear(false);
      onRefreshOverview?.();
    } catch (e) {
      notify(e.message, 'error');
    } finally {
      setClearing(false);
    }
  }

  return (
    <AdminSection title="数据备份与体检" subtitle="查看站点存储占用、导出完整归档包或纯 JSON 快照，并清理冗余编辑草稿。">
      <div className="studio-health-grid">
        <div className="stat-card">
          <span><Database size={13} style={{ verticalAlign: -2, marginRight: 4 }} />数据文件体积</span>
          <strong>{formatBytes(storage.dbSizeBytes)}</strong>
          <small>data.json 实时存储</small>
        </div>
        <div className="stat-card">
          <span><HardDrive size={13} style={{ verticalAlign: -2, marginRight: 4 }} />图库文件占用</span>
          <strong>{formatBytes(storage.uploadBytes)}</strong>
          <small>{storage.uploadCount} 个文件{storage.orphanUploadCount ? `（${storage.orphanUploadCount} 未引用）` : ''}</small>
        </div>
        <div className="stat-card">
          <span><Layers size={13} style={{ verticalAlign: -2, marginRight: 4 }} />文章修订历史</span>
          <strong>{totals.revisions}</strong>
          <small>每篇文章自动保留最近 50 版</small>
        </div>
        <div className="stat-card">
          <span><FileText size={13} style={{ verticalAlign: -2, marginRight: 4 }} />自动保存草稿</span>
          <strong>{totals.workingDrafts}</strong>
          <small>编辑器独立工作副本</small>
        </div>
      </div>

      <section className="backup-panel" style={{ maxWidth: '100%' }}>
        <h2 style={{ marginTop: 0 }}>导出完整备份</h2>
        <p>
          完整归档包（<code>.tar.gz</code>）包含全部文章、短记、年度档案、作品、旅行、分类、留言评论、修改历史、站点配置以及 <code>uploads/</code> 目录下所有上传图片。建议在每次大更新或批量整理前导出留档。
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '18px 0' }}>
          <a className="admin-primary-button" href={`${BASE_PATH}/api/admin/backup`}>
            <Download size={17} />
            下载完整备份（.tar.gz）
          </a>
          <a
            className="studio-chip-btn"
            style={{ height: 44, padding: '0 18px', textDecoration: 'none' }}
            href={`${BASE_PATH}/api/admin/export-json`}
          >
            <FileJson size={17} />
            仅导出数据快照（data.json）
          </a>
          {totals.workingDrafts > 0 ? (
            <button
              type="button"
              className="studio-chip-btn is-danger"
              style={{ height: 44, padding: '0 16px' }}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={16} /> 清理 {totals.workingDrafts} 份残留工作副本
            </button>
          ) : null}
        </div>
        <p style={{ marginBottom: 0, fontSize: 13 }}>
          <strong>恢复提醒：</strong>在服务端恢复 <code>data.json</code> 或离线编辑数据前，请务必先执行 <code>pm2 stop princevlog</code>，替换完成后再 <code>pm2 start princevlog</code>，避免内存缓存写回覆盖恢复文件。
        </p>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="清理自动保存的工作副本"
        message={`确定清空全部 ${totals.workingDrafts} 份未提交的编辑器自动保存副本吗？已保存的正式文章与草稿文章不受任何影响。`}
        confirmText={clearing ? '清理中…' : '确认清理'}
        onConfirm={clearDrafts}
        onCancel={() => setConfirmClear(false)}
      />
    </AdminSection>
  );
}
