import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, ChevronUp, Play, X } from 'lucide-react';
import poster from '../assets/cinema/2026.webp';
import thumbnail from '../assets/cinema/thumbs/2026.webp';
import './letterFilm.css';

export const LETTER_SLUG = 'my-2026-year-review';
const BVID = 'BV1FpSMzPEaJ';
const TITLE = '写给可欣的一封信';
const PLAYER = `https://player.bilibili.com/player.html?bvid=${BVID}&p=1&autoplay=0&danmaku=0`;

function WatchOnSite() {
  return (
    <a className="letter-external" href={`https://www.bilibili.com/video/${BVID}`}
      target="_blank" rel="noopener noreferrer" aria-label="去 B 站看（新窗口）">
      去 B 站看 <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}

// Mount the third-party frame only on demand. Unmounting stops playback, including audio.
function Player({ onClose, dialog = false }) {
  const [loaded, setLoaded] = useState(false);
  const Collapse = dialog ? X : ChevronUp;
  return (
    <div className="letter-player">
      <div className="letter-bar">
        <strong>{TITLE}</strong>
        <button type="button" className="letter-close" onClick={onClose} autoFocus>
          <Collapse size={18} aria-hidden="true" />{dialog ? '关闭' : '收起'}
        </button>
      </div>
      <div className="letter-screen">
        <iframe title={`${TITLE} · 白昼渐长配乐版 · 哔哩哔哩播放器`} src={PLAYER}
          allowFullScreen allow="fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setLoaded(true)} />
      </div>
      <div className="letter-foot">
        <span role="status">{loaded ? '点击播放键观看，可全屏阅读。' : '正在载入 B 站播放器…'}</span>
        <WatchOnSite />
      </div>
    </div>
  );
}

export function LetterDialog({ onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      trigger?.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <dialog ref={dialog} className="letter-dialog" aria-label={TITLE}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <Player dialog onClose={onClose} />
    </dialog>,
    document.body
  );
}

export function LetterFilm({ variant }) {
  const [open, setOpen] = useState(false);
  const section = useRef(null);
  const trigger = useRef(null);
  const wasOpen = useRef(false);
  const article = variant === 'article';

  useLayoutEffect(() => {
    const node = section.current;
    if (open || wasOpen.current || (!article && window.location.hash === '#letter')) {
      node.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    if (!open && wasOpen.current) trigger.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open, article]);

  const show = () => setOpen(true);
  return (
    <section id="letter" ref={section} tabIndex={-1} aria-label="年末来信"
      className={`letter-film letter-${variant}${open ? ' is-open' : ''}`}>
      {open ? <Player onClose={() => setOpen(false)} /> : <>
        {!article && (
          <button className="letter-poster" type="button" aria-label={`观看《${TITLE}》，12 分 22 秒`}
            style={{ backgroundImage: `url("${thumbnail}")` }} onClick={show}>
            <img src={poster} alt="" decoding="async" />
            <span><Play size={21} fill="currentColor" aria-hidden="true" /></span>
            <b>12:22</b>
          </button>
        )}
        <div className="letter-copy">
          <div className="letter-date"><time dateTime="2026-12-22">2026.12.22</time>　/　年末来信</div>
          <h2>{article ? '一封来自冬至的信' : TITLE}</h2>
          {article
            ? <p>“以前，我总喜欢在鼓励你的时候说，等你的好消息。今天想把那个‘好’字去掉。”</p>
            : <p>冬至刚过，我请 ChatGPT 给我写了一封信。<br />这是它的回答，配乐《白昼渐长》。</p>}
          <div className="letter-actions">
            <button ref={trigger} type="button" className="letter-watch" onClick={show}>
              {article && <Play size={15} fill="currentColor" aria-hidden="true" />}
              {article ? '观看完整视频 · 12:22' : '在这里播放'}
            </button>
            <WatchOnSite />
          </div>
        </div>
      </>}
    </section>
  );
}
