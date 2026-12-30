import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, ArrowUpRight, Check, CornerDownLeft, Feather, Link2, MailOpen, Quote, X } from 'lucide-react';
import { frameFor } from './frames.js';
import { request } from '../site.js';
import { jumpToResponse, returnToArticle } from './readingAnchors.js';
import './letter.css';

export function useReviewedArticle(article, endpoint) {
  const [update, setUpdate] = useState(null);
  useEffect(() => {
    if (!article?.letterPending) return;
    const controller = new AbortController();
    const { signal } = controller;
    const deadline = Date.now() + 180_000;
    let timer;

    async function check() {
      if (!document.hidden) {
        try {
          const { review, updatedAt, busy } = await request(endpoint + '?fields=review', { signal });
          if (signal.aborted) return;
          if (updatedAt !== article.updatedAt || !busy || review?.content) {
            setUpdate({ article, review: updatedAt === article.updatedAt && review?.content ? review : null });
            return;
          }
        } catch (error) {
          if (signal.aborted) return;
          if (error.status === 404) {
            setUpdate({ article, review: null });
            return;
          }
        }
      }
      if (Date.now() > deadline) setUpdate({ article, review: null });
      else timer = setTimeout(check, 6000);
    }

    timer = setTimeout(check, 5000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [article, endpoint]);
  return useMemo(() => article && article === update?.article ? { ...article, astraReview: update.review, letterPending: false } : article, [article, update]);
}

function findPassage(root, quote) {
  if (!quote || !root) return null;
  return Array.from(root.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, td, pre'))
    .find(node => node.textContent.includes(quote)) || null;
}

// A quote may cross emphasis or link boundaries. Build a range without rewriting the markdown.
function quoteRange(root, quote) {
  const start = root.textContent.indexOf(quote);
  if (start < 0) return null;
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let offset = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const end = offset + node.length;
    if (offset <= start && start < end) range.setStart(node, start - offset);
    if (end >= start + quote.length) {
      range.setEnd(node, start + quote.length - offset);
      return range;
    }
    offset = end;
  }
  return null;
}

function CopyLetterLink() {
  const [status, setStatus] = useState('');
  const input = useRef(null);
  const url = window.location.origin + window.location.pathname + '#astra';
  useEffect(() => {
    if (status === 'manual') input.current?.select();
    if (status !== 'done') return;
    const timer = setTimeout(() => setStatus(''), 2200);
    return () => clearTimeout(timer);
  }, [status]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('done');
    } catch {
      setStatus('manual');
      input.current?.select();
    }
  }
  return (
    <>
      <button type="button" onClick={copy} aria-live="polite">
        {status === 'done' ? <><Check size={15} />链接已复制</> : <><Link2 size={15} />复制回信链接</>}
      </button>
      {status === 'manual' && <input ref={input} aria-label="回信链接，请手动复制" readOnly value={url} onFocus={e => e.target.select()} />}
    </>
  );
}

export function AstraLetter({ review, year, neighbors = [], Link, sageLabel }) {
  const letter = useRef(null);
  const [passage, setPassage] = useState(null);
  const [atSource, setAtSource] = useState(false);
  const stamp = frameFor(year).preview;

  function openLetter() {
    setAtSource(false);
    letter.current?.focus({ preventScroll: true });
    letter.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  useLayoutEffect(() => {
    const root = letter.current?.closest('.article-reading-main')?.querySelector('.markdown');
    setPassage(findPassage(root, review.quote));
  }, [review]);

  useEffect(() => {
    if (!atSource || !passage) return;
    const previous = passage.getAttribute('tabindex');
    const range = quoteRange(passage, review.quote);
    const precise = range && window.CSS?.highlights && window.Highlight;
    if (precise) CSS.highlights.set('astra-excerpt', new Highlight(range));
    passage.classList.add('astra-source');
    if (!precise) passage.classList.add('astra-source-fallback');
    passage.tabIndex = -1;
    passage.focus({ preventScroll: true });
    if (range?.getBoundingClientRect) {
      const rect = range.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + rect.top + rect.height / 2 - window.innerHeight * .47, behavior: 'instant' });
    } else passage.scrollIntoView({ block: 'center', behavior: 'instant' });
    function close(event) {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) openLetter();
    }
    document.addEventListener('keydown', close);
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setAtSource(false);
    }, { rootMargin: '80px' }) : null;
    observer?.observe(passage);
    return () => {
      observer?.disconnect();
      document.removeEventListener('keydown', close);
      if (precise) CSS.highlights.delete('astra-excerpt');
      passage.classList.remove('astra-source', 'astra-source-fallback');
      if (previous == null) passage.removeAttribute('tabindex');
      else passage.setAttribute('tabindex', previous);
    };
  }, [passage, atSource, review.quote]);

  return (
    <section id="astra" className="astra-letter" ref={letter} tabIndex={-1} aria-labelledby="astra-heading">
      <header className={stamp ? 'has-stamp' : ''}>
        <div className="astra-byline"><MailOpen size={19} /> GPT-6.3 Astra 回信</div>
        {stamp && <img className="astra-stamp" alt="" loading="lazy" src={stamp} width="90" height="66" />}
        <h2 id="astra-heading">{review.title}</h2>
        {review.updatedAt && <time dateTime={review.updatedAt}>{new Date(review.updatedAt).toLocaleDateString('zh-CN', {
          year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Shanghai'
        })}</time>}
      </header>
      {passage && <button type="button" className="astra-quote" onClick={() => setAtSource(true)}>
        <Quote size={19} aria-hidden="true" />
        <span>{review.quote}</span>
        <small>定位原文 <ArrowUpRight size={15} /></small>
      </button>}
      <div className="astra-body">
        {review.content.split(/\n+/).filter(Boolean).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
      </div>
      <footer>
        <span>由 GPT-6.3 Astra 根据本篇原文生成</span>
        <CopyLetterLink />
        {sageLabel && <a href="#sage" onClick={jumpToResponse}><Feather size={15} />{sageLabel}</a>}
        <button type="button" onClick={returnToArticle}><ArrowUp size={15} />回到原文</button>
      </footer>
      <nav className="letter-neighbors" aria-label="继续读信">
        {neighbors.map(item => (
          <Link key={item.slug} to={`/article/${encodeURIComponent(item.slug)}#astra`}>
            <time>{item.year} 年的回信</time>
            <strong>{item.title} ↗</strong>
          </Link>
        ))}
        <Link className="letter-inbox-link" to="/articles?view=letters"><MailOpen size={17} /> 所有回信</Link>
      </nav>
      {atSource && createPortal(
        <div className="astra-return">
          <button type="button" onClick={openLetter}><CornerDownLeft size={17} /> 回到 Astra 回信</button>
          <button type="button" aria-label="留在原文" title="留在原文" onClick={() => setAtSource(false)}><X size={17} /></button>
        </div>, document.body
      )}
    </section>
  );
}
