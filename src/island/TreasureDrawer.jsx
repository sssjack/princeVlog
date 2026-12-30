import { useModalFocus } from '../site.js';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Coins,
  Download,
  Flashlight,
  KeyRound,
  Laptop,
  Lock,
  Mountain,
  Music,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Ticket,
  Unlock,
  X,
} from 'lucide-react';
import { TICKET_GREETINGS } from './config.js';
import {
  TREASURE_EXHIBITS,
  getOrCreateVisitorTicket,
  updateVisitorTicket,
} from './treasure.js';

export const RELIC_ICONS = {
  ticket: Ticket,
  camera: Camera,
  book: BookOpen,
  sparkles: Sparkles,
  key: KeyRound,
  laptop: Laptop,
  coins: Coins,
  music: Music,
  flashlight: Flashlight,
  mountain: Mountain,
};

export function TreasureCodexModal({
  open,
  onClose,
  found = [],
  unlocked = false,
  onVisitVault,
  onNavigateToClue,
  onRead,
  onReset,
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => { if (!open) setConfirmReset(false); }, [open]);
  const dialogRef = useModalFocus(open, onClose);
  if (!open) return null;
  const foundSet = new Set(found);
  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div ref={dialogRef} className="island-modal codex-modal" role="dialog" aria-modal="true" aria-label="探索图鉴" onMouseDown={(e) => e.stopPropagation()}>
        <header className="island-modal-head">
          <div>
            <span>FIELD GUIDE · 寻找失踪的十件展品</span>
            <h2>个人探索图鉴</h2>
            <p>已收集 {found.length} / {TREASURE_EXHIBITS.length} 件展品 · 集齐全部十件即可放下通往「迷雾收藏岛」的木桥</p>
          </div>
          <button type="button" className="island-modal-close" aria-label="关闭图鉴" onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="codex-progress-track">
          <i style={{ width: `${(found.length / TREASURE_EXHIBITS.length) * 100}%` }} />
        </div>

        <div className="codex-grid is-ten">
          {TREASURE_EXHIBITS.map((item, idx) => {
            const collected = foundSet.has(item.id);
            const Icon = RELIC_ICONS[item.symbol] || Sparkles;
            const code = `NO.${String(idx + 1).padStart(2, '0')}`;
            return (
              <article key={item.id} className={`codex-slot ${collected ? 'is-found' : ''}`} style={{ '--slot-color': item.color }}>
                <div className="codex-slot-icon">
                  <Icon size={20} />
                </div>
                <div className="codex-slot-copy">
                  <small>
                    {code} · {item.zoneName}
                    {collected ? <em><Check size={12} /> 已收入</em> : <em><Lock size={12} /> 未发现</em>}
                  </small>
                  <h3>{collected ? item.name : `失踪展品：${item.shortName}`}</h3>
                  <p>{collected ? item.story : `线索：${item.hint}`}</p>
                  {collected && onRead ? (
                    <button type="button" className="codex-clue-link" onClick={() => {
                      onClose?.();
                      onRead(item);
                    }}>
                      读展品故事 <BookOpen size={13} />
                    </button>
                  ) : !collected && onNavigateToClue ? (
                    <button
                      type="button"
                      className="codex-clue-link"
                      onClick={() => {
                        onClose?.();
                        onNavigateToClue(item);
                      }}
                    >
                      前往线索区 <ArrowRight size={12} />
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        <footer className="codex-footer">
          {confirmReset ? (
            <div className="codex-reset-check" role="group" aria-label="确认重置探索进度">
              <strong>清空这台设备上的展品和彩蛋记录？</strong>
              <button type="button" className="codex-reset-btn" autoFocus onClick={() => setConfirmReset(false)}>保留记录</button>
              <button type="button" className="codex-reset-btn" onClick={() => { onReset(); setConfirmReset(false); }}>确认清空</button>
            </div>
          ) : (
            <button type="button" className="codex-reset-btn" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} /> 重置探索进度
            </button>
          )}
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

function wrapCanvasText(ctx, text, maxWidth) {
  const chars = [...String(text || '')];
  const lines = [];
  let line = '';
  for (let i = 0; i < chars.length; i += 1) {
    const next = line + chars[i];
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = chars[i];
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function downloadTicketPng({ ticket, foundCount, totalCount, totalArticles, unlocked }) {
  try {
    const canvas = document.createElement('canvas');
    const W = 1200;
    const H = 520;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    const sans = '"Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
    const serif = '"Noto Serif SC", "Songti SC", Georgia, serif';

    // Warm cream background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fffaf0');
    bg.addColorStop(1, '#f7ebd4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle coral top accent bar
    ctx.fillStyle = unlocked ? '#0f766e' : '#e05a2b';
    ctx.fillRect(0, 0, W, 14);

    // Outer frame
    ctx.strokeStyle = 'rgba(24, 41, 36, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 34, W - 48, H - 58);

    // Stub area tint
    const splitX = 870;
    ctx.fillStyle = 'rgba(224, 90, 43, 0.055)';
    ctx.fillRect(splitX, 34, W - 24 - splitX, H - 58);

    // Dashed perforation line
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(24, 41, 36, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(splitX, 34);
    ctx.lineTo(splitX, H - 24);
    ctx.stroke();
    ctx.restore();

    // Notch punch circles
    ctx.fillStyle = '#182924';
    ctx.beginPath();
    ctx.arc(splitX, 24, 18, 0, Math.PI * 2);
    ctx.arc(splitX, H - 14, 18, 0, Math.PI * 2);
    ctx.fill();

    // Left main text
    ctx.fillStyle = '#e05a2b';
    ctx.font = `700 17px ${sans}`;
    ctx.fillText('ADMIT ONE · FREE PASS · 人生群岛纪念票', 64, 90);

    ctx.fillStyle = '#182924';
    ctx.font = `800 54px ${serif}`;
    ctx.fillText('Museum of My Life', 64, 158);

    ctx.fillStyle = '#475569';
    ctx.font = `600 22px ${sans}`;
    ctx.fillText('人生群岛 · 一日登岛通票', 64, 198);

    // Meta 4 columns
    const meta = [
      ['登岛日期', ticket.issuedDate],
      ['随机参观编号', ticket.serial],
      ['馆藏篇目', totalArticles == null ? '人生群岛' : `${totalArticles} 篇公开文章`],
      ['探险进度', `${foundCount} / ${totalCount} 件`],
    ];
    meta.forEach(([label, val], idx) => {
      const mx = 64 + (idx % 2) * 390;
      const my = 248 + Math.floor(idx / 2) * 72;
      ctx.fillStyle = '#64748b';
      ctx.font = `600 15px ${sans}`;
      ctx.fillText(label, mx, my);
      ctx.fillStyle = '#182924';
      ctx.font = `700 24px ${sans}`;
      ctx.fillText(val, mx, my + 30);
    });

    // Greeting quote
    ctx.fillStyle = '#334155';
    ctx.font = `italic 19px ${serif}`;
    const lines = wrapCanvasText(ctx, `“${ticket.greeting}”`, 750).slice(0, 2);
    lines.forEach((ln, i) => ctx.fillText(ln, 64, 412 + i * 28));

    // Honest disclaimer
    ctx.fillStyle = '#64748b';
    ctx.font = `500 13px ${sans}`;
    ctx.fillText('注：票面编号为本地随机纪念编号，非全球唯一访客号。', 64, 474);

    // Right stub stamp
    const cx = 1022;
    ctx.save();
    ctx.translate(cx, 148);
    ctx.rotate(-0.14);
    ctx.strokeStyle = unlocked ? '#b45309' : '#e05a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = unlocked ? '#b45309' : '#e05a2b';
    ctx.textAlign = 'center';
    ctx.font = `700 18px ${sans}`;
    ctx.fillText(unlocked ? '荣誉探险家' : '今日已检票', 0, 6);
    ctx.font = `600 11px ${sans}`;
    ctx.fillText('VERIFIED PASS', 0, 26);
    ctx.restore();

    // Daodao signature flourish
    ctx.save();
    ctx.fillStyle = '#182924';
    ctx.textAlign = 'center';
    ctx.font = `700 14px ${sans}`;
    ctx.fillText('馆长亲签 · CURATOR', cx, 266);
    ctx.font = `italic 700 34px ${serif}`;
    ctx.fillStyle = '#8d5534';
    ctx.fillText('岛岛', cx - 12, 314);
    // Tiny paw print next to signature
    ctx.fillStyle = '#c8552d';
    ctx.beginPath();
    ctx.ellipse(cx + 38, 308, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    [[-8, -10], [0, -13], [8, -10]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(cx + 38 + px, 308 + py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
    // Signature underline stroke
    ctx.strokeStyle = '#8d5534';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 56, 326);
    ctx.quadraticCurveTo(cx, 336, cx + 52, 322);
    ctx.stroke();
    ctx.restore();

    // Decorative barcode stripes seeded from serial
    const barsX = 918;
    const barsY = 384;
    const seed = ticket.serial.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    ctx.fillStyle = '#182924';
    let bx = barsX;
    for (let i = 0; i < 34 && bx < 1126; i += 1) {
      const w = ((seed + i * 7) % 3) * 2 + 2;
      if (i % 2 === 0 || (seed + i) % 3 !== 0) {
        ctx.fillRect(bx, barsY, w, 58);
      }
      bx += w + 3;
    }
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.font = `600 13px monospace`;
    ctx.fillText(ticket.serial, cx, 464);

    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `museum-of-my-life-${ticket.serial.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  }
}

export function VisitorTicketModal({
  open,
  onClose,
  foundCount = 0,
  unlocked = false,
  totalArticles,
  onTicketSeen,
  onNotify,
}) {
  const [ticket, setTicket] = useState(() => getOrCreateVisitorTicket().ticket);

  useEffect(() => {
    if (!open) return undefined;
    const { ticket: current } = getOrCreateVisitorTicket();
    if (!current.seen) {
      const updated = updateVisitorTicket({ seen: true });
      setTicket(updated);
      onTicketSeen?.();
    } else {
      setTicket(current);
    }
  }, [open, onTicketSeen]);

  const dialogRef = useModalFocus(open, onClose);
  if (!open) return null;

  function remixGreeting() {
    const others = TICKET_GREETINGS.filter((g) => g !== ticket.greeting);
    const next = others[Math.floor(Math.random() * others.length)] || TICKET_GREETINGS[0];
    setTicket(updateVisitorTicket({ greeting: next }));
  }

  function handleSaveImage() {
    const ok = downloadTicketPng({
      ticket,
      foundCount,
      totalCount: TREASURE_EXHIBITS.length,
      totalArticles,
      unlocked,
    });
    onNotify?.(ok ? '纪念票 PNG 已生成并开始保存！' : '当前浏览器暂不支持导出图片，可以截图留念哦。');
  }

  return (
    <div className="island-modal-backdrop" onMouseDown={onClose}>
      <div ref={dialogRef} className="island-modal ticket-modal" role="dialog" aria-modal="true" aria-label="今日参观门票" onMouseDown={(e) => e.stopPropagation()}>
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
                <dd>{ticket.issuedDate}</dd>
              </div>
              <div>
                <dt>随机参观编号</dt>
                <dd>{ticket.serial}</dd>
              </div>
              <div>
                <dt>馆藏篇目</dt>
                <dd>{totalArticles == null ? '人生群岛' : totalArticles + ' 篇公开文章'}</dd>
              </div>
              <div>
                <dt>探险进度</dt>
                <dd>{foundCount} / {TREASURE_EXHIBITS.length}</dd>
              </div>
            </dl>
            <blockquote className="ticket-greeting">“{ticket.greeting}”</blockquote>
            <p className="ticket-disclaimer">本地随机纪念编号，非全球唯一访客号。</p>
          </div>
          <div className="ticket-stub">
            <span className={`ticket-stamp ${unlocked ? 'is-gold' : ''}`}>
              {unlocked ? '荣誉探险家' : '今日已检票'}
            </span>
            <div className="ticket-signature" aria-label="馆长岛岛签名">
              <small>CURATOR SIGNATURE</small>
              <svg viewBox="0 0 140 54" width="124" height="48" aria-hidden="true">
                <text x="48" y="34" textAnchor="middle" fill="#8d5534" fontSize="28" fontStyle="italic" fontWeight="700" fontFamily="serif">
                  岛岛
                </text>
                <g fill="#c8552d" transform="translate(102, 26)">
                  <ellipse cx="0" cy="3" rx="7" ry="5.5" />
                  <circle cx="-6" cy="-5" r="2.4" />
                  <circle cx="0" cy="-7" r="2.4" />
                  <circle cx="6" cy="-5" r="2.4" />
                </g>
                <path d="M16 42 Q70 50 122 39" fill="none" stroke="#8d5534" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="ticket-barcode" aria-hidden="true" />
            <small className="ticket-stub-serial">{ticket.serial}</small>
          </div>
        </div>
        <div className="ticket-actions">
          <button type="button" className="ticket-remix-btn" onClick={remixGreeting}>
            <RefreshCw size={14} /> 换一句欢迎语
          </button>
          <button type="button" className="ticket-download-btn" onClick={handleSaveImage}>
            <Download size={15} /> 保存纪念票图片
          </button>
        </div>
      </div>
    </div>
  );
}
