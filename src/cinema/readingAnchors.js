import { createContext, useLayoutEffect } from 'react';

export const ArticleResponses = createContext([]);
const responses = new Set(['#sage', '#astra']);

export function isReviewView(params) {
  // Keep bookmarks from the original archive working.
  return ['reviews', 'letters'].includes(params.get('view'));
}

function focusResponse(hash) {
  if (!responses.has(hash)) return;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  const toc = document.querySelector('.toc-disclosure');
  if (toc && window.matchMedia('(max-width: 980px)').matches) toc.open = false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
}

export function jumpToResponse(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const hash = event.currentTarget.hash;
  if (!responses.has(hash)) return;
  event.preventDefault();
  const state = { ...window.history.state };
  if (!responses.has(window.location.hash)) state.readingTop = window.scrollY;
  window.history.replaceState(state, '', hash);
  focusResponse(hash);
}

export function clearResponseAnchor() {
  const { readingTop, ...state } = window.history.state || {};
  if (responses.has(window.location.hash)) {
    window.history.replaceState(state, '', window.location.pathname + window.location.search);
  }
  return readingTop;
}

export function returnToArticle() {
  const readingTop = clearResponseAnchor();
  const source = document.querySelector('.article-reading-main > .markdown');
  source?.focus({ preventScroll: true });
  if (Number.isFinite(readingTop)) window.scrollTo({ top: readingTop, behavior: 'instant' });
  else source?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

// The hash may be present before React has loaded the article. A late font or
// image can move both responses. Never fight a reader who has started scrolling.
export function useReadingAnchor(article) {
  const hasSage = Boolean(article?.aiReview?.content);
  const hasAstra = Boolean(article?.astraReview?.content);
  useLayoutEffect(() => {
    const hash = window.location.hash;
    if (!responses.has(hash) || !(hash === '#sage' ? hasSage : hasAstra)) return;
    const main = document.querySelector('.article-reading-main');
    const observer = main && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      if (window.location.hash === hash) focusResponse(hash);
    }) : null;
    const inputs = ['wheel', 'pointerdown', 'touchstart', 'keydown'];
    function stop() {
      observer?.disconnect();
      clearTimeout(timer);
      inputs.forEach(event => window.removeEventListener(event, stop));
    }
    const timer = setTimeout(stop, 5000);
    inputs.forEach(event => window.addEventListener(event, stop, { passive: true }));
    observer?.observe(main);
    focusResponse(hash);
    return stop;
  }, [hasSage, hasAstra]);
  useLayoutEffect(() => {
    const onHash = () => focusResponse(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
}
