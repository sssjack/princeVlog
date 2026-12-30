import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

export const BASE = (import.meta.env.BASE_URL || '/princevlog/').replace(/\/$/, '');

export async function request(endpoint, options = {}) {
  const form = options.body instanceof FormData;
  let response;
  try {
    response = await fetch(`${BASE}/api${endpoint}`, {
      credentials: 'include',
      ...options,
      headers: {
        ...(!form && options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
      body: form || !options.body ? options.body : JSON.stringify(options.body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('暂时无法连接到网站，请检查网络后重试。');
  }
  if (response.status === 204) return {};
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('服务暂时无法响应，请稍后重试。');
  }
  if (!response.ok) {
    const error = new Error(payload?.error || '请求失败，请稍后重试。');
    error.status = response.status;
    throw error;
  }
  return payload;
}

// Do not keep a client cache of previously public records. Cancel obsolete
// searches and never display a response belonging to a different query.
export function useLoad(endpoint) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState(null);
  const retry = useCallback(() => setAttempt(n => n + 1), []);
  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    const { signal } = controller;
    const response = typeof endpoint === 'function' ? endpoint(signal) : request(endpoint, { signal });
    response.then(data => {
        if (!signal.aborted) setState({ endpoint, attempt, data });
      })
      .catch(error => {
        if (!signal.aborted) setState({ endpoint, attempt, error: error.message, status: error.status });
      });
    return () => controller.abort();
  }, [endpoint, attempt]);
  if (state?.endpoint !== endpoint || state?.attempt !== attempt) return { loading: Boolean(endpoint), retry };
  return { ...state, retry };
}

export function routeFromLocation() {
  const { pathname, search } = window.location;
  const relative = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname;
  return (relative.replace(/\/+$/, '') || '/') + search;
}

const NAVIGATED = 'princevlog:navigate';
const QUERY_CHANGED = 'princevlog:query';

function subscribeQuery(update) {
  const events = ['popstate', NAVIGATED, QUERY_CHANGED];
  events.forEach(type => window.addEventListener(type, update));
  return () => events.forEach(type => window.removeEventListener(type, update));
}

export function useSiteQuery() {
  return useSyncExternalStore(subscribeQuery, () => window.location.search);
}

export function replaceSiteQuery(path, params) {
  const query = params.toString();
  window.history.replaceState(window.history.state, '', BASE + path + (query ? '?' + query : ''));
  window.dispatchEvent(new Event(QUERY_CHANGED));
}

export function goToRoute(to) {
  if (typeof to !== 'string' || !/^\/(?![\/\\])/.test(to)) return;
  const target = new URL(BASE + to, window.location.origin);
  const from = routeFromLocation();
  if (target.pathname === location.pathname && target.search === location.search && target.hash) {
    if (location.hash === target.hash) document.getElementById(target.hash.slice(1))?.scrollIntoView({ block: 'start' });
    else location.hash = target.hash;
    return;
  }
  if (from === to) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  const { history } = window;
  history.replaceState({ ...history.state, scrollTop: window.scrollY }, '');
  history.pushState({ from }, '', BASE + to);
  window.dispatchEvent(new Event(NAVIGATED));
}

// Restore once the asynchronous list has its content. A wheel, touch or key
// always takes precedence over a delayed scroll restoration.
function restorePosition(top) {
  if (!top || typeof ResizeObserver === 'undefined') {
    window.scrollTo({ top, behavior: 'instant' });
    return;
  }
  const observer = new ResizeObserver(tryRestore);
  const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  const timer = window.setTimeout(stop, 4000);
  function stop() {
    observer.disconnect();
    window.clearTimeout(timer);
    events.forEach(type => window.removeEventListener(type, stop));
  }
  function tryRestore() {
    window.scrollTo({ top, behavior: 'instant' });
    if (Math.abs(window.scrollY - top) < 2) stop();
  }
  events.forEach(type => window.addEventListener(type, stop, { passive: true }));
  observer.observe(document.body);
  tryRestore();
  return stop;
}

export function useSiteRoute() {
  const [entry, setEntry] = useState(() => ({ route: routeFromLocation() }));
  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const onNavigate = event => {
      const top = event.type === 'popstate' ? window.history.state?.scrollTop : 0;
      setEntry({ route: routeFromLocation(), top: top || 0 });
    };
    window.addEventListener('popstate', onNavigate);
    window.addEventListener(NAVIGATED, onNavigate);
    return () => {
      window.removeEventListener('popstate', onNavigate);
      window.removeEventListener(NAVIGATED, onNavigate);
      window.history.scrollRestoration = previous;
    };
  }, []);
  useLayoutEffect(() => {
    if (entry.top == null || (location.hash && !entry.top)) return;
    document.getElementById('main-content')?.focus({ preventScroll: true });
    return restorePosition(entry.top);
  }, [entry]);
  return entry.route;
}

export function cycleFocus(event, container) {
  if (event.key !== 'Tab') return;
  const items = Array.from(container.querySelectorAll(
    'a[href], button, input:not([type="hidden"]), textarea, select, summary, [tabindex]'
  )).filter(item => item.tabIndex >= 0 && !item.disabled && item.getClientRects().length > 0);
  const start = event.shiftKey ? items.at(-1) : items[0];
  const end = event.shiftKey ? items[0] : items.at(-1);
  if (document.activeElement === end || !items.includes(document.activeElement)) {
    event.preventDefault();
    start?.focus();
  }
}

// The studio and visitor tools use custom overlays. Keep the calling control
// available when a dialog closes, including when another tool is opened from it.
export function useModalFocus(open, onClose, initialSelector = 'button') {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const node = ref.current;
    if (!open || !node) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = event => {
      if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close.current?.();
      } else {
        cycleFocus(event, node);
      }
    };
    node.addEventListener('keydown', onKey);
    node.querySelector(initialSelector)?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = overflow;
      node.removeEventListener('keydown', onKey);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open, initialSelector]);
  return ref;
}

// Native disclosure menus should close on outside focus or pointer input.
// Do not affect ordinary article details that are intentionally left open.
export function useDisclosureMenu({ media } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const screen = media && window.matchMedia(media);
    function dismiss(event) {
      if (screen && !screen.matches) return;
      if (node.open && !node.contains(event.target)) node.open = false;
    }
    function key(event) {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented || !node.open) return;
      if (screen ? !screen.matches : node.querySelector('[aria-expanded="true"]')) return;
      node.open = false;
      node.querySelector('summary').focus();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    node.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      node.removeEventListener('keydown', key);
    };
  }, [media]);
  return ref;
}
