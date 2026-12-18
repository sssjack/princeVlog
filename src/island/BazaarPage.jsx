import React, { useState } from 'react';
import { ArrowRight, Dices, Sparkles, Trophy } from 'lucide-react';
import { playIslandChime } from './config.js';
import { useTreasureGame } from './treasure.js';

const REAL_QUOTES = [
  { text: '把时间花在热爱的事情上，答案会慢慢长出来。', source: '站点座右铭' },
  { text: '人生就是旅行者 1 号，一场不能回头的漂浮宇宙探测之旅。', source: '《这一年--我的2023》' },
  { text: '对于恰当的提问者，当他在寻找答案时，答案也在寻找他。', source: '《这一年--我的2022》' },
  { text: '如果今天还没变厉害，那就先变可爱一点。', source: '关于我 · 阳光小简历' },
  { text: 'The darkest hour is just before the dawn.（黎明前的一刻是最黑暗的。）', source: '《这一年--我的2025》' },
  { text: '人们带着问题来到世界上，能不能找到不重要，但不找——这是不行的。', source: '《这一年--我的2019》' },
  { text: '知道有些事情无法靠努力办成，但明知办不成也要试一试。', source: '《这一年--我的2018》' },
];

const REAL_DETOURS = [
  {
    year: '2018',
    tag: 'DETOUR #01',
    title: '人生第一份客服：干了十天',
    desc: '前七天在仓库熟悉产品被评价“一脸懵”，第十天被 HR 单独约谈，理由之一竟然是“总上厕所”。',
    lesson: '还好后面换了渔具厂客服，靠自学撑了下来。',
    slug: 'zhe-yi-nian-wo-de-2018',
  },
  {
    year: '2021',
    tag: 'DETOUR #02',
    title: '存款 900 元时的《面壁计划》',
    desc: '年初创业退租，卡里只剩 900 块，跑去城市书店每天啃 6 小时代码；母亲还从头上薅出 14 根白头发。',
    lesson: '从 Java 听不懂转 Python，居然真走通了。',
    slug: 'zhe-yi-nian-wo-de-2021',
  },
  {
    year: '2022',
    tag: 'DETOUR #03',
    title: '面试连跪十四场的秋天',
    desc: '聊了不下几千个岗位，整月失业，面试题像高考一样连跪 14 场，同时上家还拖欠着工资。',
    lesson: '复盘错题、改投大公司、顺手学会了劳动仲裁。',
    slug: 'zhe-yi-nian-wo-de-2022',
  },
  {
    year: '2024',
    tag: 'DETOUR #04',
    title: '计划骑行 400 公里，60 公里告辞',
    desc: '一月雄心勃勃和大哥约好一路骑到清远 400 km，结果骑到虎门 60 km 腿就先投票弃权了。',
    lesson: '从此认真恢复锻炼，4 月开始运动频率直线上升。',
    slug: 'my-2024-year-review',
  },
  {
    year: '2025',
    tag: 'DETOUR #05',
    title: '科目三：第五次终结战',
    desc: '从 3 月考到 6 月，在无数次紧张与复盘里熬过四次挂科，第五次终于稳稳拿下驾照并提车。',
    lesson: '换个靠谱私教 + 拆解细节，比硬扛管用十倍。',
    slug: 'my-2025-year-review',
  },
];

const USELESS_REPLIES = [
  '都说了，按了也没用。',
  '真的没用，别不信邪。',
  '嗯，你刚刚消耗了大约 0.0001 卡路里。',
  '岛岛正在码头用望远镜偷偷看你点第 4 下……',
  '叮咚！好吧你赢了——恭喜掉落隐藏展品「“按了也没用”铜徽章」！',
  '徽章已经给你啦，再按就是纯属解压了。',
  '解压成功 +1，祝你今天下班不加班！',
];

export function BazaarPage({ navigate, soundEnabled = false, onNotify, customQuotes = null }) {
  const quotes = Array.isArray(customQuotes) && customQuotes.length > 0 ? customQuotes : REAL_QUOTES;
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pressCount, setPressCount] = useState(0);
  const [flipped, setFlipped] = useState({});
  const treasure = useTreasureGame();

  function spinGacha() {
    playIslandChime('tap', soundEnabled);
    setSpinning(true);
    window.setTimeout(() => {
      setQuoteIdx((prev) => {
        if (quotes.length <= 1) return 0;
        let next = Math.floor(Math.random() * quotes.length);
        if (next === prev) next = (prev + 1) % quotes.length;
        return next;
      });
      setSpinning(false);
    }, 320);
  }

  function pressUseless() {
    const next = pressCount + 1;
    setPressCount(next);
    if (next >= 5 && !treasure.has('odd-badge')) {
      const res = treasure.collect('odd-badge');
      playIslandChime(res.unlockedNow ? 'unlock' : 'collect', soundEnabled);
      onNotify?.(
        res.unlockedNow
          ? `集齐 ${treasure.total} 件展品！迷雾收藏岛已正式解锁！`
          : `发现失踪展品「“按了也没用”铜徽章」（${res.count}/${treasure.total}）`
      );
    } else {
      playIslandChime('tap', soundEnabled);
    }
  }

  const activeQuote = quotes[quoteIdx % quotes.length];
  const reply = pressCount > 0 ? USELESS_REPLIES[Math.min(pressCount - 1, USELESS_REPLIES.length - 1)] : '温馨提示：本按钮没有任何实际功能。';

  return (
    <section className="page-shell bazaar-page">
      <div className="exhibit-top-bar">
        <button type="button" className="back-pill-link" onClick={() => navigate('/')}>
          ← 返回人生群岛
        </button>
        <span className="exhibit-zone-tag" style={{ '--tag-color': '#d97706' }}>
          EX-04 · WHIMSICAL BAZAAR
        </span>
      </div>

      <div className="page-title bazaar-hero">
        <span>NO SERIOUS BUSINESS ALLOWED</span>
        <h1>不正经集市</h1>
        <p>
          这里是整座小岛最松弛的角落：一台从真实文章里随机吐句子的扭蛋机、一面自嘲式“弯路与名场面”翻牌墙，以及一颗馆长强烈建议别按的按钮。
        </p>
      </div>

      <div className="bazaar-playground">
        {/* Gacha Quote Vending Machine */}
        <article className="bazaar-machine">
          <div className="bazaar-machine-head">
            <span>GACHA · 01</span>
            <strong>真言扭蛋售货机</strong>
          </div>
          <div className={`bazaar-capsule-window ${spinning ? 'is-spinning' : ''}`}>
            <blockquote>“{activeQuote.text}”</blockquote>
            <cite>—— {activeQuote.source}</cite>
          </div>
          <button type="button" className="bazaar-action-btn" onClick={spinGacha}>
            <Dices size={17} /> 拧一下，抽一句
          </button>
        </article>

        {/* Useless Button + Hidden Relic #4 */}
        <article className="bazaar-machine is-useless">
          <div className="bazaar-machine-head">
            <span>EXPERIMENT · 02</span>
            <strong>按一下也没用的按钮</strong>
          </div>
          <div className="useless-stage">
            <button
              type="button"
              className="big-red-button"
              onClick={pressUseless}
              aria-label="按一下也没用的按钮"
            >
              <span>{pressCount === 0 ? '别按' : `已按 ${pressCount} 次`}</span>
            </button>
            <p className="useless-reply" aria-live="polite">{reply}</p>
            {treasure.has('odd-badge') ? (
              <span className="relic-claimed-pill"><Trophy size={13} /> 已获得隐藏徽章</span>
            ) : null}
          </div>
        </article>
      </div>

      {/* Authentic Detours & Funny Milestones Wall */}
      <section className="bazaar-detours">
        <div className="bazaar-section-head">
          <span><Sparkles size={15} /> 真实展品 · 均摘自公开年终总结</span>
          <h2>当时觉得天塌了，回头看有点好笑的瞬间</h2>
          <p>点击任意展签翻看后续；不编造任何段子，全部出自真实存档。</p>
        </div>

        <div className="detour-grid">
          {REAL_DETOURS.map((item) => {
            const isFlipped = Boolean(flipped[item.tag]);
            return (
              <article
                key={item.tag}
                className={`detour-card ${isFlipped ? 'is-flipped' : ''}`}
                onClick={() => setFlipped((prev) => ({ ...prev, [item.tag]: !prev[item.tag] }))}
              >
                <div className="detour-meta">
                  <span>{item.tag}</span>
                  <strong>{item.year}</strong>
                </div>
                <h3>{item.title}</h3>
                <p>{isFlipped ? `后来怎么样：${item.lesson}` : item.desc}</p>
                <div className="detour-foot">
                  <span>{isFlipped ? '点击翻回原话' : '点击翻看后续 ↻'}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/article/${item.slug}`);
                    }}
                  >
                    看原文 <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}
