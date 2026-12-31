import { createContext, useLayoutEffect } from 'react';

export const SageLabel = createContext('');

function focusSage() {
  if (window.location.hash !== '#sage') return;
  const target = document.getElementById('sage');
  if (!target) return;
  const toc = document.querySelector('.toc-disclosure');
  if (toc && window.matchMedia('(max-width: 980px)').matches) toc.open = false;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
}

export function jumpToSage(event) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  window.history.replaceState(window.history.state, '', '#sage');
  focusSage();
}

export function clearSageAnchor() {
  if (window.location.hash === '#sage') {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
}

// The hash may be present before React has loaded the article. A late font or
// image can move the notes. Never fight a reader who has started scrolling.
export function useReadingAnchor(hasSage) {
  useLayoutEffect(() => {
    if (!hasSage || window.location.hash !== '#sage') return;
    const main = document.querySelector('.article-reading-main');
    const observer = main && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(focusSage) : null;
    const inputs = ['wheel', 'pointerdown', 'touchstart', 'keydown'];
    function stop() {
      observer?.disconnect();
      clearTimeout(timer);
      inputs.forEach(event => window.removeEventListener(event, stop));
    }
    const timer = setTimeout(stop, 5000);
    inputs.forEach(event => window.addEventListener(event, stop, { passive: true }));
    observer?.observe(main);
    focusSage();
    return stop;
  }, [hasSage]);
  useLayoutEffect(() => {
    if (!hasSage) return;
    window.addEventListener('hashchange', focusSage);
    return () => window.removeEventListener('hashchange', focusSage);
  }, [hasSage]);
}
