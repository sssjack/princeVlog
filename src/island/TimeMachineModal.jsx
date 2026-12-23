import React, { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronUp, X } from 'lucide-react';
import { YEAR_CHRONICLE } from './yearChronicle.js';
import lighthouse from '../assets/time-voyage.webp';
import './timeVoyage.css';

// Short captions leave room for the horizon. The expanded text lives in YEAR_CHRONICLE.
const CAPTIONS = {
  2018: ['二十岁的第一台电脑', '那年，我换了四份工作，买下一台二手 ThinkPad。'],
  2019: ['第一次南下', '有人问我为什么不去南方。后来，我去了深圳。'],
  2020: ['回威海，自己创业', '八月，我告别深圳，回到威海租了一间办公室。'],
  2021: ['只剩九百元的春天', '退掉办公室后，我每天去书店学六个小时编程。'],
  2022: ['第三次去深圳', '这一回，我成了程序员，也搭起了第一个个人网站。'],
  2023: ['最后一科', '三次去湖南考英语。十二月，我终于考完了自考最后一科。'],
  2024: ['雨夜登黄山', '这一年拿到了本科毕业证，冒雨爬了黄山，也离开了深圳。'],
  2025: ['五年，终于破晓', '拿到工学学士学位的这一年，我开着自己的车去了济南。'],
  2026: ['未完的航行日志', '这一年的故事，还在发生。'],
};

function YearDial({ keys, index, onSelect }) {
  return (
    <div className="voyage-dial">
      <input
        type="range"
        min={0}
        max={keys.length - 1}
        value={index}
        aria-label="选择年份"
        aria-valuetext={`${keys[index]} 年`}
        onChange={(event) => onSelect(event.target.valueAsNumber)}
      />
      <div className="voyage-scale" style={{ '--steps': keys.length - 1 }}>
        {keys.map((year, i) => (
          <div className="voyage-station" key={year}>
            <button
              type="button"
              tabIndex={-1}
              aria-pressed={i === index}
              onClick={() => onSelect(i)}
            >
              {year}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimeVoyage({ years, initialYear, onClose, onTravelYear, onViewTimeline }) {
  const dialog = useRef(null);
  const [selection, setSelection] = useState(String(initialYear));
  const [expanded, setExpanded] = useState(false);
  const archives = new Map((years || []).filter((year) => year?.year != null).map((year) => [String(year.year), year]));
  const keys = [...new Set([...Object.keys(YEAR_CHRONICLE), ...archives.keys()])].sort();
  const year = keys.includes(selection) ? selection : '2021';
  const index = keys.indexOf(year);
  const archive = archives.get(year);
  const meta = YEAR_CHRONICLE[year];
  const [title, caption] = CAPTIONS[year] || [archive?.theme || '年度档案', '翻开这一年的记录。'];
  const canTravel = Boolean(archive && onTravelYear);
  const stats = [
    [archive?.articleCount ?? archive?.articles?.length, '篇文章'],
    [archive?.eventCount ?? archive?.events?.length, '个节点'],
    [archive?.photoCount ?? archive?.photos?.length, '张照片'],
  ].filter(([value]) => value > 0).map(([value, unit]) => `${value} ${unit}`);

  useLayoutEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);

  function selectYear(nextIndex) {
    if (!keys[nextIndex] || nextIndex === index) return;
    setExpanded(false);
    setSelection(keys[nextIndex]);
  }

  function handleKey(event) {
    event.stopPropagation();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') event.preventDefault();
    if (event.target.type === 'range') return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      selectYear(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  }

  return (
    <dialog
      ref={dialog}
      className="time-voyage"
      aria-label="人生时间机器"
      onKeyDown={handleKey}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div className="voyage-stage" data-year={year}>
        <img className="voyage-scene" src={lighthouse} alt="" draggable={false} />
        <button type="button" className="voyage-close" aria-label="关闭时间机器" onClick={onClose}>
          <X size={23} />
        </button>
        <div className="voyage-copy">
          <div className="voyage-place">
            时间灯塔 <span>/</span> {meta?.city || '年度档案'}
          </div>
          <strong className="voyage-year">{year}</strong>
          <section aria-live="polite" aria-atomic="true">
            <h2>{title}</h2>
            <p>{expanded ? meta?.hook : caption}</p>
            {stats.length > 0 ? <small>{stats.join(' · ')}</small> : null}
          </section>
          <div className="voyage-actions">
            {canTravel ? (
              <button type="button" onClick={() => onTravelYear(year)}>
                进入年度档案 <ArrowRight size={20} />
              </button>
            ) : (
              <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded ? <>收起 <ChevronUp size={20} /></> : <>读这一段 <ArrowRight size={20} /></>}
              </button>
            )}
            {expanded && onViewTimeline ? (
              <button type="button" onClick={() => { onClose(); onViewTimeline(); }}>
                查看时间轴 <ArrowRight size={17} />
              </button>
            ) : null}
          </div>
        </div>
        <YearDial keys={keys} index={index} onSelect={selectYear} />
      </div>
    </dialog>
  );
}

export function TimeMachineModal({ open, initialYear = '2021', ...props }) {
  return open ? <TimeVoyage initialYear={initialYear} {...props} /> : null;
}
