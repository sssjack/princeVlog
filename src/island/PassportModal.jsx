import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Compass, Stamp, X } from 'lucide-react';
import { ISLAND_ZONES } from './config.js';
import { getOrCreateVisitorTicket, getReadArticleCount } from './treasure.js';

const STAMP_KEY = 'princevlog-passport-stamps-v1';
const STAMP_EVENT = 'princevlog-passport-sync';

function readStamps() {
  try {
    const raw = window.localStorage.getItem(STAMP_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function recordZoneStamp(zoneId) {
  if (!zoneId) return;
  try {
    const current = readStamps();
    if (current[zoneId]) return;
    const now = new Date();
    const stampedAt = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
    const next = { ...current, [zoneId]: stampedAt };
    window.localStorage.setItem(STAMP_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(STAMP_EVENT, { detail: next }));
  } catch {
    // Ignore storage errors.
  }
}

export function usePassportStamps() {
  const [stamps, setStamps] = useState(readStamps);
  useEffect(() => {
    const onSync = (e) => setStamps(e.detail || readStamps());
    const onStorage = (e) => { if (e.key === STAMP_KEY) setStamps(readStamps()); };
    window.addEventListener(STAMP_EVENT, onSync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(STAMP_EVENT, onSync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return stamps;
}

function getExplorerRank(stampCount, relicCount, readCount) {
  const score = stampCount * 2 + relicCount * 2 + readCount;
  if (relicCount >= 10 || score >= 28) return { title: '荣誉探险家', en: 'HONORARY EXPLORER' };
  if (score >= 16) return { title: '资深策展学徒', en: 'SENIOR CURATOR APPRENTICE' };
  if (score >= 7) return { title: '群岛漫游者', en: 'ISLAND WANDERER' };
  return { title: '初登码头访客', en: 'NEW ARRIVAL' };
}

const STAMP_SHAPES = {
  dock: 'round',
  lighthouse: 'diamond',
  forest: 'oval',
  bay: 'ticket',
  bazaar: 'star',
  mist: 'gold',
};

export function PassportModal({
  open,
  onClose,
  navigate,
  relicCount = 0,
  relicTotal = 10,
  eggCount = 0,
  unlocked = false,
  onOpenCodex,
}) {
  const stamps = usePassportStamps();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const { ticket } = getOrCreateVisitorTicket();
  const readCount = getReadArticleCount();
  const stampCount = Object.keys(stamps).length;
  const rank = getExplorerRank(stampCount, relicCount, readCount);

  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div
        className="island-modal passport-modal"
        role="dialog"
        aria-modal="true"
        aria-label="人生群岛登岛护照"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button type="button" className="island-modal-close" aria-label="关闭护照" onClick={onClose}>
          <X size={18} />
        </button>

        <div className="passport-book">
          {/* Left Page: Holder Identity & Stats */}
          <section className="passport-page is-left">
            <div className="passport-crest">
              <Compass size={20} />
              <span>MUSEUM OF MY LIFE · PASSPORT</span>
            </div>
            <h2>人生群岛登岛护照</h2>
            <p className="passport-sub">VISITOR EXPLORATION DOSSIER</p>

            <div className="passport-rank-box">
              <Award size={20} />
              <div>
                <small>{rank.en}</small>
                <strong>{rank.title}</strong>
              </div>
            </div>

            <dl className="passport-facts">
              <div><dt>护照编号</dt><dd>{ticket.serial}</dd></div>
              <div><dt>签发日期</dt><dd>{ticket.issuedDate}</dd></div>
              <div><dt>展区邮戳</dt><dd>{stampCount} / {ISLAND_ZONES.length}</dd></div>
              <div><dt>寻宝展品</dt><dd>{relicCount} / {relicTotal}</dd></div>
              <div><dt>已读馆藏</dt><dd>{readCount} 篇</dd></div>
              <div><dt>发现彩蛋</dt><dd>{eggCount} 个</dd></div>
            </dl>

            <p className="passport-note">
              每抵达一个展区，护照都会自动盖上一枚专属复古邮戳；所有记录仅保存在本地浏览器，不采集任何隐私。
            </p>
          </section>

          {/* Right Page: 6 Exhibition Visa Stamps */}
          <section className="passport-page is-right">
            <header className="passport-stamps-head">
              <span><Stamp size={14} /> 六大展区通关邮戳</span>
              <small>VISAS &amp; ENDORSEMENTS</small>
            </header>

            <div className="passport-stamps-grid">
              {ISLAND_ZONES.map((z) => {
                const dateStamped = stamps[z.id];
                const locked = z.id === 'mist' && !unlocked;
                const shape = STAMP_SHAPES[z.id] || 'round';
                return (
                  <button
                    key={z.id}
                    type="button"
                    className={`passport-stamp-cell shape-${shape} ${dateStamped ? 'is-stamped' : ''}`}
                    style={{ '--stamp-color': z.accent }}
                    onClick={() => {
                      onClose?.();
                      if (locked) onOpenCodex?.();
                      else navigate?.(z.route);
                    }}
                  >
                    {dateStamped ? (
                      <div className="ink-stamp">
                        <span>{z.code}</span>
                        <strong>{z.name}</strong>
                        <small>{dateStamped}</small>
                      </div>
                    ) : (
                      <div className="empty-stamp">
                        <span>{z.code}</span>
                        <strong>{z.name}</strong>
                        <small>{locked ? '待解锁' : '点击前往打卡'} <ArrowRight size={11} /></small>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
