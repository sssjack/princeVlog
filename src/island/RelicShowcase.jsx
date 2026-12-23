import React, { useEffect, useRef, useState } from 'react';
import { Music2, Power, RotateCw } from 'lucide-react';
import { TREASURE_EXHIBITS } from './treasure.js';
import laptop from '../assets/relic-showcase-laptop.webp';
import coin from '../assets/relic-showcase-coin.webp';
import harmonica from '../assets/relic-showcase-harmonica.webp';
import './relic-showcase.css';

const exhibits = [
  {
    id: 'thinkpad-mini', year: '2018', city: '威海', name: '二手电脑',
    image: laptop, icon: Power, action: '开机，读这一段',
    headline: ['四份工作，', '一台二手电脑。'],
    caption: '二十岁那年，我买下了第一台 ThinkPad。',
  },
  {
    id: 'nine-hundred-coin', year: '2021', city: '威海', name: '九百元纪念币',
    image: coin, icon: RotateCw, action: '转一转，读这一段',
    headline: ['只剩九百元，', '我去了书店。'],
    caption: '退掉办公室后，我每天在书店学六个小时编程。',
  },
  {
    id: 'harmonica-2022', year: '2022', city: '深圳', name: '十孔口琴',
    image: harmonica, icon: Music2, action: '拿起口琴，读这一段',
    headline: ['下班以后，', '吹一支曲子。'],
    caption: '第三次来深圳，我成了程序员，也学会了吹口琴。',
  },
].map(entry => ({ ...entry, item: TREASURE_EXHIBITS.find(item => item.id === entry.id) }));

export function RelicShowcase({ onRead }) {
  const [selected, setSelected] = useState(exhibits[0]);
  const [opening, setOpening] = useState(false);
  const timer = useRef(null);
  const { year, city, headline, caption, image, icon: Icon, action, item } = selected;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function readStory() {
    if (opening) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onRead(item);
      return;
    }
    setOpening(true);
    timer.current = window.setTimeout(() => {
      setOpening(false);
      onRead(item);
    }, 280);
  }

  return (
    <section className="feature-width relic-showcase" aria-label="本期特展" data-island-zone="forest">
      <div className="relic-showcase-stage" data-opening={opening}>
        <button type="button" className="relic-showcase-object" onClick={readStory}
          aria-label={`阅读${item.name}的故事`} aria-disabled={opening}>
          <img key={item.id} data-relic={item.symbol} src={image} alt="" width="724" height="724" loading="lazy" />
        </button>
        <div className="relic-showcase-copy">
          <div aria-live="polite" aria-atomic="true">
            <span>本期特展　/　{city} · {year}</span>
            <h2>{headline[0]}<br />{headline[1]}</h2>
            <p>{caption}</p>
          </div>
          <button type="button" className="relic-showcase-read" onClick={readStory} aria-disabled={opening}>
            <Icon size={20} aria-hidden="true" />{action}
          </button>
        </div>
      </div>
      <div className="relic-showcase-index" role="group" aria-label="选择展品">
        {exhibits.map(entry => (
          <button type="button" key={entry.id} aria-pressed={entry === selected}
            disabled={opening} onClick={() => setSelected(entry)}>
            <img src={entry.image} alt="" width="72" height="72" loading="lazy" />
            <time>{entry.year}</time>
            {entry.name}
          </button>
        ))}
      </div>
    </section>
  );
}
