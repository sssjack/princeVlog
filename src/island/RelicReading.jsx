import React, { useLayoutEffect, useRef } from 'react';
import { ArrowRight, BookOpen, Clock3, X } from 'lucide-react';
import { TREASURE_EXHIBITS } from './treasure.js';
import { YEAR_CHRONICLE, extractArticleYearKey } from './yearChronicle.js';
import { cycleFocus } from '../site.js';
import { HiddenRelicButton } from './HiddenRelicButton.jsx';
import './relicReading.css';

// The exhibit descriptions are public curatorial text, independent of whether
// the owner has published the full article or the annual archive.
const stories = {
  'hidden-notebook': {
    year: '2018', title: '二十岁的十个计划', action: '翻开笔记',
    intro: '那年元旦，我翻开 B5 笔记本，写下了新年的十个计划。',
    reflection: '那一年，我在流水线上倒过三班，也去夜市摆过摊。纸上的十条计划之外，还有四份工作和一台二手电脑。',
    match: /B5|中性笔|十[个条项]计划/i, next: 'thinkpad-mini',
  },
  'thinkpad-mini': {
    year: '2018', title: '第一台二手电脑', action: '按下开机键',
    intro: '二十岁，四份工作，一台陪了我好几年的 ThinkPad。',
    reflection: '三年后，我退掉了办公室，开始每天在书店学编程。回头看这台电脑，最想翻出来的，是那段从头学起的日子。',
    match: /thinkpad|二手(?:笔记本|电脑)/i, next: 'nine-hundred-coin',
  },
  'nine-hundred-coin': {
    year: '2021', title: '只剩九百元的春天', action: '翻看纪念币',
    intro: '退租之后，城市书店成了我每天学编程的地方。',
    reflection: '在城市书店，我每天花六个小时学代码。六月，我第二次去了深圳，从 Java 转向 Python，也第一次靠自己写的小工具赚到了钱。',
    match: /(?:900|九百)(?:块|元)|城市书店|面壁计划/, next: 'harmonica-2022',
  },
  'harmonica-2022': {
    year: '2022', title: '下班后的一支口琴', action: '翻看故事',
    intro: '第三次到深圳，我成了程序员，也学会了吹口琴。',
    reflection: '同一年，我搭起了自己的第一个网站，也曾连续十四场面试失利。把这些起起落落写进年终总结时，我也想给下班后的几支曲子留个位置。',
    match: /口琴/, next: 'flashlight-2024',
  },
  'flashlight-2024': {
    year: '2024', title: '雨夜，一束手电光', action: '点亮手电',
    intro: '十月的黄山下着小雨，我打着手电走进了山里。',
    reflection: '这趟雨夜徒步之后，我告别深圳，回到了威海。再往后翻一年，山路又出现在了我的记录里，这次换成了峨眉山。',
    match: /黄山/, next: 'emei-compass',
  },
  'emei-compass': {
    year: '2025', title: '走了二十二个小时', action: '看看登山徽',
    intro: '一年后，又上了一座山。这次的终点是峨眉山顶。',
    reflection: '那年我还拿到了工学学士学位，买了第一辆车。十二月，我开着它离开威海，搬去了济南。',
    match: /峨眉/, next: 'hidden-notebook',
  },
};

export const featuredRelics = ['hidden-notebook', 'flashlight-2024', 'nine-hundred-coin', 'thinkpad-mini', 'harmonica-2022', 'emei-compass']
  .map(id => ({ ...stories[id], item: TREASURE_EXHIBITS.find(item => item.id === id) }));

export function findRelicPassage(root, id) {
  const story = stories[id];
  if (!story || !root) return null;
  const matches = node => story.match.test(node.textContent);
  return Array.from(root.querySelectorAll('p, li')).find(matches)
    || Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6')).find(matches);
}

export function RelicReading({ item, articles, onRead, onClose, onTravel, navigate, soundEnabled, onNotify }) {
  const dialogRef = useRef(null);
  const titleRef = useRef(null);
  const story = stories[item.id];
  const year = story?.year;
  const archive = YEAR_CHRONICLE[year];
  const article = story && articles?.find(a => a.slug && extractArticleYearKey(a) === year);
  const next = TREASURE_EXHIBITS.find(other => other.id === story?.next);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const trigger = document.activeElement;
    const prior = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = prior;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    dialogRef.current.scrollTop = 0;
    titleRef.current.focus({ preventScroll: true });
  }, [item.id]);

  function visit(path) {
    onClose();
    navigate(path);
  }

  return (
    <dialog ref={dialogRef} className="relic-reading" aria-labelledby="relic-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onKeyDown={event => { cycleFocus(event, event.currentTarget); event.stopPropagation(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="relic-leaf" key={item.id} style={{ '--relic-ink': item.color }}>
        <div className="relic-rail">
          <span><BookOpen size={17} aria-hidden="true" /> {item.code}　/　{item.shortName}</span>
          <button type="button" onClick={onClose} aria-label="合上故事"><X size={20} aria-hidden="true" /></button>
        </div>
        <article>
          <small>{archive ? `${year}　·　${archive.city}` : item.zoneName}</small>
          <h2 id="relic-title" ref={titleRef} tabIndex={-1}>{story?.title || item.name}</h2>
          <p>{item.story}</p>
          {story && <p>{story.reflection}</p>}
        </article>
        <div className="relic-links">
          {Array.isArray(articles) && item.route.startsWith('/article/') && !article && (
            <HiddenRelicButton exhibitId={item.id} soundEnabled={soundEnabled} onNotify={onNotify} />
          )}
          {article && (
            <button type="button" onClick={() => visit(`/article/${encodeURIComponent(article.slug)}?relic=${item.id}`)}>
              <BookOpen size={16} /> 读当年的原文
            </button>
          )}
          {story ? (
            <button type="button" onClick={() => { onClose(); onTravel(year); }}>
              <Clock3 size={16} /> 回到 {year} 年
            </button>
          ) : (
            <button type="button" onClick={() => visit(item.route)}>走进{item.zoneName} <ArrowRight size={16} /></button>
          )}
        </div>
        {next && <button className="relic-next" type="button" onClick={() => onRead(next)}>
          <span>下一件　{stories[next.id].year}</span>
          <strong>{stories[next.id].title}</strong><ArrowRight size={19} aria-hidden="true" />
        </button>}
      </div>
    </dialog>
  );
}
