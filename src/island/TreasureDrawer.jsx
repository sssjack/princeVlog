import React, { useMemo } from 'react';
import { BookOpen, Camera, Check, KeyRound, Lock, RotateCcw, Sparkles, Ticket, Unlock, X } from 'lucide-react';
import { TREASURE_EXHIBITS } from './treasure.js';

const ICONS = {
  ticket: Ticket,
  camera: Camera,
  book: BookOpen,
  sparkles: Sparkles,
  key: KeyRound,
};

export function TreasureCodexModal({ open, onClose, found = [], unlocked = false, onVisitVault, onReset }) {
  if (!open) return null;
  const foundSet = new Set(found);
  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div className="island-modal codex-modal" role="dialog" aria-modal="true" aria-label="探索图鉴" onMouseDown={(e) => e.stopPropagation()}>
        <header className="island-modal-head">
          <div>
            <span>FIELD GUIDE · 寻找失踪的五件展品</span>
            <h2>个人探索图鉴</h2>
            <p>已收集 {found.length} / {TREASURE_EXHIBITS.length} 件展品 · 集齐即可放下通往「迷雾收藏岛」的木桥</p>
          </div>
          <button type="button" className="island-modal-close" aria-label="关闭图鉴" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="codex-progress-track">
          <i style={{ width: `${(found.length / TREASURE_EXHIBITS.length) * 100}%` }} />
        </div>

        <div className="codex-grid">
          {TREASURE_EXHIBITS.map((item, idx) => {
            const collected = foundSet.has(item.id);
            const Icon = ICONS[item.symbol] || Sparkles;
            return (
              <article key={item.id} className={`codex-slot ${collected ? 'is-found' : ''}`} style={{ '--slot-color': item.color }}>
                <div className="codex-slot-icon">
                  <Icon size={22} />
                </div>
                <div className="codex-slot-copy">
                  <small>
                    NO.0{idx + 1} · {item.zoneName}
                    {collected ? <em><Check size={12} /> 已收入</em> : <em><Lock size={12} /> 未发现</em>}
                  </small>
                  <h3>{collected ? item.name : `失踪展品：${item.shortName}`}</h3>
                  <p>{collected ? item.story : `线索：${item.hint}`}</p>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="codex-footer">
          <button type="button" className="codex-reset-btn" onClick={onReset}>
            <RotateCcw size={14} /> 重置探索进度
          </button>
          {unlocked ? (
            <button type="button" className="codex-vault-btn" onClick={() => { onClose(); onVisitVault?.(); }}>
              <Unlock size={16} /> 登上迷雾收藏岛
            </button>
          ) : (
            <span className="codex-lock-note"><Lock size={14} /> 还差 {TREASURE_EXHIBITS.length - found.length} 件即可解锁</span>
          )}
        </footer>
      </div>
    </div>
  );
}

export function VisitorTicketModal({ open, onClose, foundCount = 0, unlocked = false, totalArticles = 10 }) {
  const serial = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `MOL-${y}${m}${d}-${String((now.getHours() * 37 + now.getMinutes() * 13 + 109) % 999).padStart(3, '0')}`;
  }, [open]);

  if (!open) return null;
  const now = new Date();
  const dateLabel = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div className="island-modal ticket-modal" role="dialog" aria-modal="true" aria-label="今日参观门票" onMouseDown={(e) => e.stopPropagation()}>
        <button type="button" className="island-modal-close" aria-label="关闭门票" onClick={onClose}>
          <X size={18} />
        </button>
        <div className="ticket-paper">
          <div className="ticket-main">
            <span className="ticket-kicker">ADMIT ONE · FREE PASS</span>
            <h2>Museum of My Life</h2>
            <p className="ticket-cn">人生群岛 · 一日登岛通票</p>
            <dl className="ticket-meta">
              <div>
                <dt>登岛日期</dt>
                <dd>{dateLabel}</dd>
              </div>
              <div>
                <dt>票号</dt>
                <dd>{serial}</dd>
              </div>
              <div>
                <dt>馆藏篇目</dt>
                <dd>{totalArticles} 篇真实记录</dd>
              </div>
              <div>
                <dt>探险进度</dt>
                <dd>{foundCount} / {TREASURE_EXHIBITS.length}</dd>
              </div>
            </dl>
            <p className="ticket-note">持本票可自由参观中央码头、时间灯塔、思想森林、记忆海湾与不正经集市。</p>
          </div>
          <div className="ticket-stub">
            <span className={`ticket-stamp ${unlocked ? 'is-gold' : ''}`}>
              {unlocked ? '荣誉探险家' : '今日已检票'}
            </span>
            <small>CURATOR: 岛岛</small>
            <div className="ticket-barcode" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
