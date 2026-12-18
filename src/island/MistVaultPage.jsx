import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, Compass, Lock, MapPin, Sparkles, Trophy } from 'lucide-react';
import { YEAR_CHRONICLE } from './yearChronicle.js';
import { TREASURE_EXHIBITS, useTreasureGame } from './treasure.js';
import { RELIC_ICONS } from './TreasureDrawer.jsx';

const BASE = (import.meta.env.BASE_URL || '/princevlog/').replace(/\/$/, '');

const ODYSSEY_STOPS = [
  { year: '2018', city: '威海', note: '二十岁 · 第一台二手 ThinkPad' },
  { year: '2019', city: '深圳', note: '初闯南方 · 首次月入过万' },
  { year: '2020', city: '威海', note: '告别打工 · 第一次创业' },
  { year: '2021', city: '深圳', note: '存款九百 · 转行敲代码' },
  { year: '2022', city: '深圳', note: '三下深圳 · 拿下 16K Offer' },
  { year: '2023', city: '深圳 · 湖南', note: '首次转正 · 自考全科通关' },
  { year: '2024', city: '威海', note: '本科毕业 · 告别深漂' },
  { year: '2025', city: '济南', note: '工学学士 · 提车赴新程' },
];

export function MistVaultPage({ navigate, onOpenCodex }) {
  const treasure = useTreasureGame();
  const [insight, setInsight] = useState(null);

  useEffect(() => {
    if (!treasure.unlocked) return undefined;
    let alive = true;
    fetch(`${BASE}/api/public/timeline`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (alive && data?.insight) setInsight(data.insight);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [treasure.unlocked]);

  return (
    <section className="page-shell vault-page">
      <div className="exhibit-top-bar">
        <button type="button" className="back-pill-link" onClick={() => navigate('/')}>
          ← 返回人生群岛
        </button>
        <span className="exhibit-zone-tag" style={{ '--tag-color': '#0f766e' }}>
          EX-99 · MIST VAULT ISLAND
        </span>
      </div>

      {!treasure.unlocked ? (
        <div className="vault-locked-box">
          <div className="vault-lock-icon">
            <Lock size={34} />
          </div>
          <span>BRIDGE CLOSED · 迷雾尚未散去</span>
          <h1>迷雾收藏岛暂未开放</h1>
          <p>
            西侧的木桥还停在半空。请先在 3D 岛屿与各大展厅中寻找「失踪的十件展品」，集齐后木桥会自动放下，解锁这份专属的秘密馆藏。
          </p>
          <div className="vault-progress-pill">
            当前进度：<strong>{treasure.count} / {treasure.total}</strong>
          </div>
          <div className="vault-locked-actions">
            <button type="button" className="solid-link" onClick={onOpenCodex}>
              <Compass size={16} /> 打开探索图鉴看线索
            </button>
            <button type="button" className="hero-ghost-link" onClick={() => navigate('/')}>
              回到小岛继续寻宝
            </button>
          </div>
        </div>
      ) : (
        <div className="vault-unlocked">
          <header className="vault-banner">
            <span className="vault-honor-badge">
              <Award size={16} /> 荣誉探险家 · HONORARY EXPLORER
            </span>
            <h1>迷雾收藏室</h1>
            <p>
              恭喜你集齐了全部十件失踪展品！西侧的薄雾已为你散去。这里珍藏着 Prince 八年十万余字航海日志的全景地图、十件纪念勋章与馆长私信。
            </p>
          </header>

          <section className="vault-trophies" aria-label="十件已集齐展品陈列">
            <span><Trophy size={14} /> 全部十件归位展品</span>
            <div className="vault-trophy-strip">
              {TREASURE_EXHIBITS.map((item) => {
                const Icon = RELIC_ICONS[item.symbol] || Sparkles;
                return (
                  <div key={item.id} className="vault-trophy-chip" style={{ '--slot-color': item.color }} title={item.story}>
                    <Icon size={15} />
                    <span>{item.shortName}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="vault-letter">
            <span><Sparkles size={14} /> 馆长 · 岛岛的致谢信</span>
            <p>
              亲爱的探险家：谢谢你愿意花时间在这么一座小小的数字岛屿上绕路、点击、翻看旧物。
              从 2018 年那张写满十条计划的 B5 纸，到 2025 年拿到工学学士学位、开着车去往济南，八年里一共有超过十万字的记录。
              它不是什么完美的成功学剧本，里面装着迷茫、挂科、裁员、连跪，也装着倔强、友情、爱与一次次重新出发。
              如果你此刻也正走在一场逆风局里，希望这座小岛能借你一点微光——毕竟，普通人也能把路越走越宽。
            </p>
            <small>—— Prince & 馆长岛岛 · 人生群岛</small>
          </section>

          <section className="vault-odyssey">
            <h2>八年迁徙航线图（2018 — 2025）</h2>
            <div className="odyssey-track">
              {ODYSSEY_STOPS.map((stop) => {
                const meta = YEAR_CHRONICLE[stop.year];
                return (
                  <button
                    key={stop.year}
                    type="button"
                    className="odyssey-stop"
                    style={{ '--stop-accent': meta?.palette?.accent || '#0f766e' }}
                    onClick={() => navigate(`/year/${stop.year}`)}
                  >
                    <small>{stop.year}</small>
                    <strong><MapPin size={14} /> {stop.city}</strong>
                    <span>{stop.note}</span>
                    <em>进入 {stop.year} 展厅 <ArrowRight size={12} /></em>
                  </button>
                );
              })}
            </div>
          </section>

          {insight?.status === 'ready' && insight.overall ? (
            <section className="vault-insight">
              <span>AI ARCHIVE COMMENTARY · {insight.model}</span>
              <h2>跨越八年的第三方注脚</h2>
              <p>{insight.overall}</p>
              {insight.personalEvaluation ? <p className="vault-eval">{insight.personalEvaluation}</p> : null}
            </section>
          ) : null}
        </div>
      )}
    </section>
  );
}
