import { createContext, useLayoutEffect } from 'react';

export const ArticleExtras = createContext([]);

function readingTarget(hash) {
  if (hash !== '#letter' && hash !== '#sage') return null;
  return document.querySelector(`.article-reading-main > ${hash}`);
}

export function isReadingAnchor() {
  return Boolean(readingTarget(window.location.hash));
}

function focusReadingAnchor() {
  const target = readingTarget(window.location.hash);
  if (!target) return;
  const toc = document.querySelector('.toc-disclosure');
  if (toc && window.matchMedia('(max-width: 980px)').matches) toc.open = false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
}

export function jumpToReadingAnchor(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const hash = event.currentTarget.hash;
  if (!readingTarget(hash)) return;
  event.preventDefault();
  window.history.replaceState(window.history.state, '', hash);
  focusReadingAnchor();
}

export function clearReadingAnchor() {
  if (isReadingAnchor()) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
}

// The hash may be present before React has loaded the article. A late font or
// image can move the target. Never fight a reader who has started scrolling.
export function useReadingAnchor(extras) {
  useLayoutEffect(() => {
    if (!extras.length || !isReadingAnchor()) return;
    const main = document.querySelector('.article-reading-main');
    const observer = main && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(focusReadingAnchor) : null;
    const inputs = ['wheel', 'pointerdown', 'touchstart', 'keydown'];
    function stop() {
      observer?.disconnect();
      clearTimeout(timer);
      inputs.forEach(event => window.removeEventListener(event, stop));
    }
    const timer = setTimeout(stop, 5000);
    inputs.forEach(event => window.addEventListener(event, stop, { passive: true }));
    observer?.observe(main);
    focusReadingAnchor();
    return stop;
  }, [extras]);
  useLayoutEffect(() => {
    if (!extras.length) return;
    window.addEventListener('hashchange', focusReadingAnchor);
    return () => window.removeEventListener('hashchange', focusReadingAnchor);
  }, [extras]);
}
