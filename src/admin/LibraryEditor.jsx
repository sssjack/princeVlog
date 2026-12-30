import React, { useEffect, useState } from 'react';
import { Download, Plus, Save } from 'lucide-react';
import { BASE, request, useLoad } from '../site.js';
import { DraftKeeper, discardWorkingCopy } from './DraftKeeper.jsx';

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
          name="year"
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
      const cleared = await discardWorkingCopy(`${kind}-${form.id || 'new'}`).then(() => true, () => false);
      setForm(null);
      setRefresh((n) => n + 1);
      if (cleared) notify?.(`已保存${TITLES[kind]}记录`, 'success');
      else notify?.('记录已保存，但旧工作副本未清除。', 'info');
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
